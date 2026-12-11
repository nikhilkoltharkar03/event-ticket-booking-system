import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/domain/errors';
import {
  CancelBookingAtomicInput,
  CreateBookingAtomicInput,
  CreateEventInput,
  EventSearchFilters,
  IBookingRepository,
  IClock,
  IEventRepository,
  UpdateEventInput,
} from '../../src/domain/interfaces';
import { BookingWithEvent, EventRecord } from '../../src/domain/types';
import { BookingService } from '../../src/services/booking.service';

class MutableClock implements IClock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
  setNow(date: Date): void {
    this.current = new Date(date.getTime());
  }
}

class InMemoryEventStore implements IEventRepository {
  public events: EventRecord[] = [];
  private sequence = 1;

  async findById(id: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }

  async findByCode(eventCode: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.eventCode === eventCode) ?? null;
  }

  async findAll(options?: { after?: Date }): Promise<EventRecord[]> {
    return this.events.filter((e) => (options?.after ? e.dateTime > options.after : true));
  }

  async search(_filters: EventSearchFilters): Promise<EventRecord[]> {
    return this.events;
  }

  async create(data: CreateEventInput): Promise<EventRecord> {
    const now = new Date();
    const record: EventRecord = {
      id: `event-${this.sequence++}`,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(record);
    return record;
  }

  async update(id: string, data: UpdateEventInput): Promise<EventRecord> {
    const idx = this.events.findIndex((e) => e.id === id);
    const updated = { ...this.events[idx], ...data, updatedAt: new Date() };
    this.events[idx] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.events = this.events.filter((e) => e.id !== id);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const idx = this.events.findIndex((e) => e.id === id);
    this.events[idx] = {
      ...this.events[idx],
      seatsAvailable: this.events[idx].seatsAvailable + seats,
    };
    return this.events[idx];
  }
}

class InMemoryBookingRepository implements IBookingRepository {
  private bookings: BookingWithEvent[] = [];
  private sequence = 1;

  constructor(private readonly eventStore: InMemoryEventStore) {}

  async createBookingWithSeatDecrement(input: CreateBookingAtomicInput): Promise<BookingWithEvent> {
    const event = this.eventStore.events.find((e) => e.id === input.eventId);
    if (!event || event.seatsAvailable < input.tickets) {
      throw new ConflictError('Not enough seats available');
    }

    event.seatsAvailable -= input.tickets;
    const booking: BookingWithEvent = {
      id: `booking-${this.sequence++}`,
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice: input.totalPrice,
      bookedAt: input.bookedAt,
      status: 'confirmed',
      event: { ...event },
    };
    this.bookings.push(booking);
    return booking;
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEvent | null> {
    const found = this.bookings.find((b) => b.id === id);
    if (!found) return null;
    const latestEvent = this.eventStore.events.find((e) => e.id === found.eventId) ?? found.event;
    return { ...found, event: { ...latestEvent } };
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());
  }

  async cancelBookingWithSeatRestore(input: CancelBookingAtomicInput): Promise<BookingWithEvent> {
    const idx = this.bookings.findIndex((b) => b.id === input.bookingId);
    if (idx === -1 || this.bookings[idx].status !== 'confirmed') {
      throw new ConflictError('Booking has already been cancelled');
    }

    this.bookings[idx].status = 'cancelled';
    const event = this.eventStore.events.find((e) => e.id === input.eventId);
    if (event) {
      event.seatsAvailable += input.tickets;
      this.bookings[idx].event = { ...event };
    }
    return { ...this.bookings[idx] };
  }
}

async function setupBookingService(nowIso = '2026-12-15T12:00:00.000Z') {
  const clock = new MutableClock(new Date(nowIso));
  const eventStore = new InMemoryEventStore();
  const bookingRepo = new InMemoryBookingRepository(eventStore);
  const service = new BookingService(eventStore, bookingRepo, clock);

  const upcomingEvent = await eventStore.create({
    eventCode: 'EVT-1',
    name: 'Indie Night',
    venue: 'Main Arena',
    category: 'concert',
    dateTime: new Date('2026-12-20T18:00:00.000Z'),
    ticketPrice: 19.99,
    seatsAvailable: 10,
  });

  return { service, eventStore, clock, upcomingEvent };
}

describe('BookingService (unit)', () => {
  it('books tickets, decrements seats, snapshots exact totalPrice, and records bookedAt', async () => {
    const { service, eventStore, upcomingEvent } = await setupBookingService();

    const booking = await service.bookTickets('user-1', upcomingEvent.id, 3);

    expect(booking.status).toBe('confirmed');
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(59.97);
    expect(booking.bookedAt).toEqual(new Date('2026-12-15T12:00:00.000Z'));

    const updatedEvent = await eventStore.findById(upcomingEvent.id);
    expect(updatedEvent?.seatsAvailable).toBe(7);
  });

  it('rejects invalid ticket counts (0, negative, decimal, NaN) without mutating seats', async () => {
    const { service, eventStore, upcomingEvent } = await setupBookingService();

    for (const badCount of [0, -2, 1.5, Number.NaN]) {
      await expect(service.bookTickets('user-1', upcomingEvent.id, badCount)).rejects.toBeInstanceOf(
        ValidationError,
      );
    }

    const unchanged = await eventStore.findById(upcomingEvent.id);
    expect(unchanged?.seatsAvailable).toBe(10);
  });

  it('rejects booking for non-existent event with NotFoundError (404)', async () => {
    const { service } = await setupBookingService();

    await expect(service.bookTickets('user-1', 'missing-event', 1)).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('rejects booking for past or already-started events without changing seats', async () => {
    const { service, eventStore } = await setupBookingService('2026-12-15T12:00:00.000Z');

    const pastEvent = await eventStore.create({
      eventCode: 'PAST',
      name: 'Past Event',
      venue: 'Hall',
      category: 'theatre',
      dateTime: new Date('2026-12-14T12:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 15,
    });

    const startingNowEvent = await eventStore.create({
      eventCode: 'NOW',
      name: 'Starting Now',
      venue: 'Hall',
      category: 'theatre',
      dateTime: new Date('2026-12-15T12:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 15,
    });

    await expect(service.bookTickets('user-1', pastEvent.id, 2)).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(service.bookTickets('user-1', startingNowEvent.id, 2)).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect((await eventStore.findById(pastEvent.id))?.seatsAvailable).toBe(15);
    expect((await eventStore.findById(startingNowEvent.id))?.seatsAvailable).toBe(15);
  });

  it('rejects booking when requested tickets exceed seatsAvailable without mutating seats', async () => {
    const { service, eventStore, upcomingEvent } = await setupBookingService();

    await expect(service.bookTickets('user-1', upcomingEvent.id, 11)).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect((await eventStore.findById(upcomingEvent.id))?.seatsAvailable).toBe(10);
  });

  it('returns only the requested user bookings ordered newest first', async () => {
    const { service, clock, upcomingEvent } = await setupBookingService('2026-12-15T10:00:00.000Z');

    await service.bookTickets('user-1', upcomingEvent.id, 1);
    clock.setNow(new Date('2026-12-15T11:00:00.000Z'));
    await service.bookTickets('user-2', upcomingEvent.id, 2);
    clock.setNow(new Date('2026-12-15T12:00:00.000Z'));
    const secondForUser1 = await service.bookTickets('user-1', upcomingEvent.id, 2);

    const user1Bookings = await service.getMyBookings('user-1');
    expect(user1Bookings).toHaveLength(2);
    expect(user1Bookings[0].id).toBe(secondForUser1.id);
  });

  it('cancels own booking before event start and restores seats', async () => {
    const { service, eventStore, upcomingEvent } = await setupBookingService();

    const booking = await service.bookTickets('user-1', upcomingEvent.id, 4);
    expect((await eventStore.findById(upcomingEvent.id))?.seatsAvailable).toBe(6);

    const cancelled = await service.cancelBooking(booking.id, 'user-1');
    expect(cancelled.status).toBe('cancelled');
    expect((await eventStore.findById(upcomingEvent.id))?.seatsAvailable).toBe(10);
  });

  it('enforces cancellation rules: 404 missing, 403 non-owner, 409 already cancelled, 400 after start', async () => {
    const { service, eventStore, clock, upcomingEvent } = await setupBookingService();

    const booking = await service.bookTickets('user-1', upcomingEvent.id, 3);

    await expect(service.cancelBooking('missing-booking', 'user-1')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(service.cancelBooking(booking.id, 'user-2')).rejects.toBeInstanceOf(
      ForbiddenError,
    );

    await service.cancelBooking(booking.id, 'user-1');
    await expect(service.cancelBooking(booking.id, 'user-1')).rejects.toBeInstanceOf(ConflictError);
    expect((await eventStore.findById(upcomingEvent.id))?.seatsAvailable).toBe(10);

    const secondBooking = await service.bookTickets('user-1', upcomingEvent.id, 2);
    clock.setNow(new Date('2026-12-20T18:00:00.000Z'));
    await expect(service.cancelBooking(secondBooking.id, 'user-1')).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect((await eventStore.findById(upcomingEvent.id))?.seatsAvailable).toBe(8);
  });
});
