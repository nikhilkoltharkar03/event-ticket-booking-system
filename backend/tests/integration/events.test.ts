import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { IClock } from '../../src/domain/interfaces';
import { createTestPrismaClient, resetDatabase } from './helpers/test-db';

class FixedClock implements IClock {
  constructor(private readonly current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
}

describe('Events API (integration)', () => {
  const prisma = createTestPrismaClient();
  const fixedClock = new FixedClock(new Date('2026-12-15T12:00:00.000Z'));
  const app = createApp({
    prisma,
    clock: fixedClock,
    jwtSecret: 'test-jwt-secret',
    adminInviteCode: 'TEST-ADMIN-CODE',
  });

  async function registerAndGetToken(role: 'USER' | 'ADMIN', suffix = '1'): Promise<string> {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: `${role} ${suffix}`,
        email: `${role.toLowerCase()}-${suffix}@example.com`,
        password: 'Password123!',
        ...(role === 'ADMIN' ? { adminInviteCode: 'TEST-ADMIN-CODE' } : {}),
      });
    return res.body.token as string;
  }

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects unauthenticated access to protected event endpoints with 401', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).get('/api/events/search?name=rock')).status).toBe(401);
    expect((await request(app).post('/api/events').send({})).status).toBe(401);
  });

  it('rejects regular USER from admin-only event mutations with 403 Forbidden', async () => {
    const userToken = await registerAndGetToken('USER');
    const authHeader = { Authorization: `Bearer ${userToken}` };

    const createRes = await request(app).post('/api/events').set(authHeader).send({
      eventCode: 'EVT-1',
      name: 'Show',
      venue: 'Hall',
      category: 'concert',
      dateTime: '2026-12-20T18:00:00.000Z',
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    expect(createRes.status).toBe(403);

    expect(
      (await request(app).put('/api/events/some-id').set(authHeader).send({ name: 'X' })).status,
    ).toBe(403);
    expect((await request(app).delete('/api/events/some-id').set(authHeader)).status).toBe(403);
    expect(
      (await request(app).post('/api/events/some-id/add-seats').set(authHeader).send({ seats: 10 }))
        .status,
    ).toBe(403);
  });

  describe('POST /api/events', () => {
    it('creates an event as Admin (201) and rejects duplicate eventCode (409)', async () => {
      const adminToken = await registerAndGetToken('ADMIN');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'rock-2026',
          name: 'Rock Fest 2026',
          venue: 'Stadium Arena',
          category: 'Concert',
          dateTime: '2026-12-22T19:00:00.000Z',
          ticketPrice: 99.99,
          seatsAvailable: 150,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.event).toMatchObject({
        id: expect.any(String),
        eventCode: 'ROCK-2026',
        name: 'Rock Fest 2026',
        venue: 'Stadium Arena',
        category: 'concert',
        ticketPrice: 99.99,
        seatsAvailable: 150,
      });

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ROCK-2026',
          name: 'Duplicate Fest',
          venue: 'Other Hall',
          category: 'concert',
          dateTime: '2026-12-24T19:00:00.000Z',
          ticketPrice: 50,
          seatsAvailable: 50,
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid event payloads (negative price, decimal seats, empty name) with 400', async () => {
      const adminToken = await registerAndGetToken('ADMIN');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: '',
          venue: 'Arena',
          category: 'sports',
          dateTime: '2026-12-24T19:00:00.000Z',
          ticketPrice: -10,
          seatsAvailable: 12.5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    it('lists only upcoming events sorted chronologically, and includes past with ?includePast=true', async () => {
      const adminToken = await registerAndGetToken('ADMIN');
      const userToken = await registerAndGetToken('USER');

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-1',
            name: 'Past Gala',
            venue: 'Old Theatre',
            category: 'theatre',
            dateTime: new Date('2026-12-10T18:00:00.000Z'),
            ticketPrice: 40,
            seatsAvailable: 20,
          },
          {
            eventCode: 'UP-2',
            name: 'Later Concert',
            venue: 'Dome',
            category: 'concert',
            dateTime: new Date('2026-12-28T20:00:00.000Z'),
            ticketPrice: 120,
            seatsAvailable: 100,
          },
          {
            eventCode: 'UP-1',
            name: 'Sooner Conf',
            venue: 'Tech Park',
            category: 'conference',
            dateTime: new Date('2026-12-19T09:00:00.000Z'),
            ticketPrice: 75,
            seatsAvailable: 60,
          },
        ],
      });

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'UP-1',
        'UP-2',
      ]);

      const allRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(allRes.status).toBe(200);
      expect(allRes.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'PAST-1',
        'UP-1',
        'UP-2',
      ]);
    });

    it('filters upcoming events by name, venue, category, date range, price range, and combined criteria', async () => {
      const userToken = await registerAndGetToken('USER');
      const auth = { Authorization: `Bearer ${userToken}` };

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'CONC-MUM',
            name: 'Arijit Live Night',
            venue: 'Mumbai Jio Garden',
            category: 'concert',
            dateTime: new Date('2026-12-20T19:00:00.000Z'),
            ticketPrice: 150,
            seatsAvailable: 200,
          },
          {
            eventCode: 'CONF-AHM',
            name: 'Software Craft Summit',
            venue: 'Ahmedabad Convention Hall',
            category: 'conference',
            dateTime: new Date('2026-12-23T10:00:00.000Z'),
            ticketPrice: 80,
            seatsAvailable: 90,
          },
          {
            eventCode: 'SPT-DEL',
            name: 'Championship Derby',
            venue: 'Delhi Stadium',
            category: 'sports',
            dateTime: new Date('2026-12-29T16:00:00.000Z'),
            ticketPrice: 45,
            seatsAvailable: 300,
          },
        ],
      });

      const byName = await request(app).get('/api/events/search?name=craft').set(auth);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONF-AHM',
      ]);

      const byVenue = await request(app).get('/api/events/search?venue=jio').set(auth);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONC-MUM',
      ]);

      const byCategory = await request(app).get('/api/events/search?category=SPORTS').set(auth);
      expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SPT-DEL',
      ]);

      const combined = await request(app)
        .get(
          '/api/events/search?minPrice=60&maxPrice=100&startDate=2026-12-21T00:00:00.000Z&endDate=2026-12-25T00:00:00.000Z',
        )
        .set(auth);
      expect(combined.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CONF-AHM',
      ]);

      const invalidRange = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set(auth);
      expect(invalidRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    it('updates event details, preserves own eventCode, rejects colliding eventCode, and handles 404', async () => {
      const adminToken = await registerAndGetToken('ADMIN');
      const auth = { Authorization: `Bearer ${adminToken}` };

      const evt1 = await prisma.event.create({
        data: {
          eventCode: 'EVT-1',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'concert',
          dateTime: new Date('2026-12-20T18:00:00.000Z'),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'EVT-2',
          name: 'Second Event',
          venue: 'Venue 2',
          category: 'sports',
          dateTime: new Date('2026-12-22T18:00:00.000Z'),
          ticketPrice: 70,
          seatsAvailable: 80,
        },
      });

      const updateOwnRes = await request(app).put(`/api/events/${evt1.id}`).set(auth).send({
        eventCode: 'EVT-1',
        name: 'Updated Name',
        ticketPrice: 60,
      });
      expect(updateOwnRes.status).toBe(200);
      expect(updateOwnRes.body.event.name).toBe('Updated Name');
      expect(updateOwnRes.body.event.ticketPrice).toBe(60);

      const collideRes = await request(app).put(`/api/events/${evt1.id}`).set(auth).send({
        eventCode: 'evt-2',
      });
      expect(collideRes.status).toBe(409);

      const notFoundRes = await request(app)
        .put('/api/events/non-existent-id')
        .set(auth)
        .send({ name: 'Ghost' });
      expect(notFoundRes.status).toBe(404);
    });

    it('deletes an event and returns 404 when missing', async () => {
      const adminToken = await registerAndGetToken('ADMIN');
      const auth = { Authorization: `Bearer ${adminToken}` };

      const evt = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'To Delete',
          venue: 'Venue',
          category: 'theatre',
          dateTime: new Date('2026-12-21T18:00:00.000Z'),
          ticketPrice: 35,
          seatsAvailable: 40,
        },
      });

      const delRes = await request(app).delete(`/api/events/${evt.id}`).set(auth);
      expect(delRes.status).toBe(200);

      const dbEvent = await prisma.event.findUnique({ where: { id: evt.id } });
      expect(dbEvent).toBeNull();

      const missingRes = await request(app).delete(`/api/events/${evt.id}`).set(auth);
      expect(missingRes.status).toBe(404);
    });

    it('adds seats atomically for valid whole integers >= 1 and rejects invalid counts', async () => {
      const adminToken = await registerAndGetToken('ADMIN');
      const auth = { Authorization: `Bearer ${adminToken}` };

      const evt = await prisma.event.create({
        data: {
          eventCode: 'SEAT-1',
          name: 'Seat Test',
          venue: 'Hall',
          category: 'conference',
          dateTime: new Date('2026-12-22T18:00:00.000Z'),
          ticketPrice: 40,
          seatsAvailable: 25,
        },
      });

      const addRes = await request(app)
        .post(`/api/events/${evt.id}/add-seats`)
        .set(auth)
        .send({ seats: 50 });

      expect(addRes.status).toBe(200);
      expect(addRes.body.event.seatsAvailable).toBe(75);

      for (const badSeats of [0, -10, 1.5, '50']) {
        const badRes = await request(app)
          .post(`/api/events/${evt.id}/add-seats`)
          .set(auth)
          .send({ seats: badSeats });
        expect(badRes.status).toBe(400);
      }

      const missingRes = await request(app)
        .post('/api/events/non-existent-id/add-seats')
        .set(auth)
        .send({ seats: 10 });
      expect(missingRes.status).toBe(404);
    });
  });
});
