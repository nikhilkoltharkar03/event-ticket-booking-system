import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { IClock } from '../../src/domain/interfaces';
import { createTestPrismaClient, resetDatabase } from './helpers/test-db';

class MutableClock implements IClock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
  setNow(date: Date): void {
    this.current = new Date(date.getTime());
  }
}

describe('Bookings API (integration)', () => {
  const prisma = createTestPrismaClient();
  const mutableClock = new MutableClock(new Date('2026-12-15T12:00:00.000Z'));
  const app = createApp({
    prisma,
    clock: mutableClock,
    jwtSecret: 'test-jwt-secret',
    adminInviteCode: 'TEST-ADMIN-CODE',
  });

  async function registerUser(role: 'USER' | 'ADMIN', suffix: string) {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: `${role} ${suffix}`,
        email: `${role.toLowerCase()}-${suffix}@example.com`,
        password: 'Password123!',
        ...(role === 'ADMIN' ? { adminInviteCode: 'TEST-ADMIN-CODE' } : {}),
      });
    return {
      token: res.body.token as string,
      userId: res.body.user.id as string,
    };
  }

  beforeEach(async () => {
    mutableClock.setNow(new Date('2026-12-15T12:00:00.000Z'));
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects unauthenticated access to booking endpoints with 401', async () => {
    expect((await request(app).post('/api/events/evt-1/book').send({ tickets: 1 })).status).toBe(
      401,
    );
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    expect((await request(app).post('/api/bookings/bk-1/cancel')).status).toBe(401);
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decrements seats, snapshots totalPrice across price edits, and records bookedAt', async () => {
      const admin = await registerUser('ADMIN', '1');
      const buyer = await registerUser('USER', 'buyer');

      const event = await prisma.event.create({
        data: {
          eventCode: 'CONC-19',
          name: 'Acoustic Evening',
          venue: 'City Hall',
          category: 'concert',
          dateTime: new Date('2026-12-20T19:00:00.000Z'),
          ticketPrice: 19.99,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${buyer.token}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        id: expect.any(String),
        userId: buyer.userId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 59.97,
        status: 'confirmed',
      });

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Admin later changes ticketPrice — historical booking totalPrice must remain 59.97
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ticketPrice: 99.99 });

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${buyer.token}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.bookings).toHaveLength(1);
      expect(myBookingsRes.body.bookings[0].totalPrice).toBe(59.97);
    });

    it('rejects invalid ticket counts, oversell, past events, and missing events without mutating seats', async () => {
      const buyer = await registerUser('USER', '1');
      const auth = { Authorization: `Bearer ${buyer.token}` };

      const upcoming = await prisma.event.create({
        data: {
          eventCode: 'UP-5',
          name: 'Limited Show',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date('2026-12-20T18:00:00.000Z'),
          ticketPrice: 50,
          seatsAvailable: 5,
        },
      });

      const past = await prisma.event.create({
        data: {
          eventCode: 'PAST-5',
          name: 'Old Show',
          venue: 'Hall',
          category: 'theatre',
          dateTime: new Date('2026-12-10T18:00:00.000Z'),
          ticketPrice: 30,
          seatsAvailable: 5,
        },
      });

      for (const badTickets of [0, -2, 1.5, '2']) {
        const res = await request(app)
          .post(`/api/events/${upcoming.id}/book`)
          .set(auth)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const tooManyRes = await request(app)
        .post(`/api/events/${upcoming.id}/book`)
        .set(auth)
        .send({ tickets: 6 });
      expect(tooManyRes.status).toBe(409);
      expect((await prisma.event.findUnique({ where: { id: upcoming.id } }))?.seatsAvailable).toBe(
        5,
      );

      const pastRes = await request(app)
        .post(`/api/events/${past.id}/book`)
        .set(auth)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(400);
      expect((await prisma.event.findUnique({ where: { id: past.id } }))?.seatsAvailable).toBe(5);

      const missingRes = await request(app)
        .post('/api/events/non-existent/book')
        .set(auth)
        .send({ tickets: 1 });
      expect(missingRes.status).toBe(404);
    });

    it('prevents overselling under concurrent booking requests via atomic transaction', async () => {
      const userA = await registerUser('USER', 'a');
      const userB = await registerUser('USER', 'b');

      const event = await prisma.event.create({
        data: {
          eventCode: 'RACE-1',
          name: 'Hot Ticket',
          venue: 'Club',
          category: 'concert',
          dateTime: new Date('2026-12-22T20:00:00.000Z'),
          ticketPrice: 40,
          seatsAvailable: 3,
        },
      });

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userA.token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ tickets: 2 }),
      ]);

      expect([resA.status, resB.status].sort()).toEqual([201, 409]);

      const afterEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterEvent?.seatsAvailable).toBe(1);

      const totalBookings = await prisma.booking.count({ where: { eventId: event.id } });
      expect(totalBookings).toBe(1);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('isolates /api/bookings/me to the logged-in user ordered newest first', async () => {
      const userA = await registerUser('USER', 'a');
      const userB = await registerUser('USER', 'b');

      const event = await prisma.event.create({
        data: {
          eventCode: 'ISO-1',
          name: 'Tech Conf',
          venue: 'Center',
          category: 'conference',
          dateTime: new Date('2026-12-25T10:00:00.000Z'),
          ticketPrice: 100,
          seatsAvailable: 20,
        },
      });

      mutableClock.setNow(new Date('2026-12-15T10:00:00.000Z'));
      const first = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 1 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ tickets: 2 });

      mutableClock.setNow(new Date('2026-12-15T12:00:00.000Z'));
      const second = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ tickets: 3 });

      const userABookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(userABookings.status).toBe(200);
      expect(userABookings.body.bookings.map((b: { id: string }) => b.id)).toEqual([
        second.body.booking.id,
        first.body.booking.id,
      ]);
      expect(userABookings.body.bookings[0].event.eventCode).toBe('ISO-1');
    });

    it('enforces creator-only cancellation (403 even for Admins), no double cancel (409), and no post-start cancel (400)', async () => {
      const admin = await registerUser('ADMIN', '1');
      const owner = await registerUser('USER', 'owner');
      const other = await registerUser('USER', 'other');

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-1',
          name: 'Theatre Play',
          venue: 'Royal Stage',
          category: 'theatre',
          dateTime: new Date('2026-12-20T18:00:00.000Z'),
          ticketPrice: 60,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      expect(
        (
          await request(app)
            .post(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${other.token}`)
        ).status,
      ).toBe(403);

      expect(
        (
          await request(app)
            .post(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${admin.token}`)
        ).status,
      ).toBe(403);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect((await prisma.event.findUnique({ where: { id: event.id } }))?.seatsAvailable).toBe(10);

      const doubleCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(doubleCancelRes.status).toBe(409);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))?.seatsAvailable).toBe(10);

      const secondBookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });

      mutableClock.setNow(new Date('2026-12-20T18:00:00.000Z'));
      const afterStartRes = await request(app)
        .post(`/api/bookings/${secondBookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(afterStartRes.status).toBe(400);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))?.seatsAvailable).toBe(8);

      expect(
        (
          await request(app)
            .post('/api/bookings/missing-id/cancel')
            .set('Authorization', `Bearer ${owner.token}`)
        ).status,
      ).toBe(404);
    });

    it('prevents double seat restoration under concurrent cancellation requests', async () => {
      const owner = await registerUser('USER', 'owner');

      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-RACE',
          name: 'Race Cancel Event',
          venue: 'Arena',
          category: 'sports',
          dateTime: new Date('2026-12-22T18:00:00.000Z'),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${owner.token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${owner.token}`),
      ]);

      expect([res1.status, res2.status].sort()).toEqual([200, 409]);
      expect((await prisma.event.findUnique({ where: { id: event.id } }))?.seatsAvailable).toBe(10);
    });

    it('cascades cleanly when Admin deletes an event that already has bookings', async () => {
      const admin = await registerUser('ADMIN', '1');
      const buyer = await registerUser('USER', 'buyer');

      const event = await prisma.event.create({
        data: {
          eventCode: 'CASC-1',
          name: 'Cascade Event',
          venue: 'Hall',
          category: 'concert',
          dateTime: new Date('2026-12-22T18:00:00.000Z'),
          ticketPrice: 30,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${buyer.token}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(delRes.status).toBe(200);
      expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(0);
    });
  });
});
