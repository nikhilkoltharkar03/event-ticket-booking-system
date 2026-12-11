import { describe, expect, it } from 'vitest';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors';
import {
  CreateEventInput,
  EventSearchFilters,
  IClock,
  IEventRepository,
  UpdateEventInput,
} from '../../src/domain/interfaces';
import { EventRecord } from '../../src/domain/types';
import { EventService } from '../../src/services/event.service';

class FixedClock implements IClock {
  constructor(private readonly current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
}

class InMemoryEventRepository implements IEventRepository {
  private events: EventRecord[] = [];
  private sequence = 1;

  async findById(id: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }

  async findByCode(eventCode: string): Promise<EventRecord | null> {
    return this.events.find((e) => e.eventCode === eventCode) ?? null;
  }

  async findAll(options?: { after?: Date }): Promise<EventRecord[]> {
    return this.events
      .filter((e) => (options?.after ? e.dateTime > options.after : true))
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
  }

  async search(filters: EventSearchFilters, options?: { after?: Date }): Promise<EventRecord[]> {
    return this.events
      .filter((e) => {
        if (options?.after && e.dateTime <= options.after) return false;
        if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) {
          return false;
        }
        if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
          return false;
        }
        if (filters.category && e.category !== filters.category.toLowerCase()) {
          return false;
        }
        if (filters.startDate && e.dateTime < filters.startDate) return false;
        if (filters.endDate && e.dateTime > filters.endDate) return false;
        if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) return false;
        if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) return false;
        return true;
      })
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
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
    const updated: EventRecord = {
      ...this.events[idx],
      ...data,
      updatedAt: new Date(),
    };
    this.events[idx] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.events = this.events.filter((e) => e.id !== id);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    const idx = this.events.findIndex((e) => e.id === id);
    const updated: EventRecord = {
      ...this.events[idx],
      seatsAvailable: this.events[idx].seatsAvailable + seats,
      updatedAt: new Date(),
    };
    this.events[idx] = updated;
    return updated;
  }
}

function createTestEventService(nowIso = '2026-12-15T12:00:00.000Z') {
  const repository = new InMemoryEventRepository();
  const clock = new FixedClock(new Date(nowIso));
  const service = new EventService(repository, clock);
  return { service, repository };
}

describe('EventService (unit)', () => {
  it('creates an event and normalizes eventCode to uppercase and category to lowercase', async () => {
    const { service } = createTestEventService();

    const created = await service.create({
      eventCode: '  evt-001  ',
      name: '  Incubyte Tech Summit  ',
      venue: '  Ahmedabad Convention Center ',
      category: '  CONFERENCE ',
      dateTime: new Date('2026-12-20T18:00:00.000Z'),
      ticketPrice: 499.5,
      seatsAvailable: 100,
    });

    expect(created).toMatchObject({
      id: 'event-1',
      eventCode: 'EVT-001',
      name: 'Incubyte Tech Summit',
      venue: 'Ahmedabad Convention Center',
      category: 'conference',
      ticketPrice: 499.5,
      seatsAvailable: 100,
    });
  });

  it('rejects duplicate eventCode case-insensitively with ConflictError (409)', async () => {
    const { service } = createTestEventService();

    await service.create({
      eventCode: 'EVT-001',
      name: 'Rock Concert',
      venue: 'City Arena',
      category: 'concert',
      dateTime: new Date('2026-12-20T18:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 200,
    });

    await expect(
      service.create({
        eventCode: ' evt-001 ',
        name: 'Another Show',
        venue: 'Other Venue',
        category: 'concert',
        dateTime: new Date('2026-12-22T18:00:00.000Z'),
        ticketPrice: 60,
        seatsAvailable: 100,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('listUpcoming returns only upcoming events sorted chronologically, and supports includePast', async () => {
    const { service } = createTestEventService('2026-12-15T12:00:00.000Z');

    await service.create({
      eventCode: 'PAST-1',
      name: 'Past Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date('2026-12-10T10:00:00.000Z'),
      ticketPrice: 20,
      seatsAvailable: 10,
    });
    await service.create({
      eventCode: 'FUT-2',
      name: 'Later Show',
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: new Date('2026-12-25T20:00:00.000Z'),
      ticketPrice: 80,
      seatsAvailable: 50,
    });
    await service.create({
      eventCode: 'FUT-1',
      name: 'Sooner Show',
      venue: 'Main Stage',
      category: 'sports',
      dateTime: new Date('2026-12-18T15:00:00.000Z'),
      ticketPrice: 40,
      seatsAvailable: 30,
    });

    const upcoming = await service.listUpcoming();
    expect(upcoming.map((e) => e.eventCode)).toEqual(['FUT-1', 'FUT-2']);

    const allEvents = await service.listUpcoming({ includePast: true });
    expect(allEvents.map((e) => e.eventCode)).toEqual(['PAST-1', 'FUT-1', 'FUT-2']);
  });

  it('searches upcoming events by name, venue, category, date range, price range, and combined filters', async () => {
    const { service } = createTestEventService('2026-12-15T12:00:00.000Z');

    await service.create({
      eventCode: 'PAST-CONF',
      name: 'Past Java Conf',
      venue: 'Pune',
      category: 'conference',
      dateTime: new Date('2026-12-12T10:00:00.000Z'),
      ticketPrice: 100,
      seatsAvailable: 50,
    });
    await service.create({
      eventCode: 'CONF-1',
      name: 'TypeScript Craft Conf',
      venue: 'Ahmedabad Hub',
      category: 'conference',
      dateTime: new Date('2026-12-20T10:00:00.000Z'),
      ticketPrice: 120,
      seatsAvailable: 50,
    });
    await service.create({
      eventCode: 'CONC-1',
      name: 'Indie Acoustic Night',
      venue: 'Mumbai Dome',
      category: 'concert',
      dateTime: new Date('2026-12-28T20:00:00.000Z'),
      ticketPrice: 45,
      seatsAvailable: 120,
    });

    expect((await service.search({ name: 'craft' })).map((e) => e.eventCode)).toEqual(['CONF-1']);
    expect((await service.search({ venue: 'mumbai' })).map((e) => e.eventCode)).toEqual(['CONC-1']);
    expect((await service.search({ category: 'CONFERENCE' })).map((e) => e.eventCode)).toEqual([
      'CONF-1',
    ]);
    expect(
      (
        await service.search({
          minPrice: 40,
          maxPrice: 60,
          startDate: new Date('2026-12-25T00:00:00.000Z'),
          endDate: new Date('2026-12-30T00:00:00.000Z'),
        })
      ).map((e) => e.eventCode),
    ).toEqual(['CONC-1']);
  });

  it('rejects invalid price or date search ranges with ValidationError (400)', async () => {
    const { service } = createTestEventService();

    await expect(service.search({ minPrice: 100, maxPrice: 50 })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      service.search({
        startDate: new Date('2026-12-30T00:00:00.000Z'),
        endDate: new Date('2026-12-20T00:00:00.000Z'),
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('updates an event, allows keeping its own eventCode, and rejects duplicate eventCode from another event', async () => {
    const { service } = createTestEventService();

    const first = await service.create({
      eventCode: 'EVT-A',
      name: 'Event A',
      venue: 'Venue A',
      category: 'concert',
      dateTime: new Date('2026-12-20T18:00:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    await service.create({
      eventCode: 'EVT-B',
      name: 'Event B',
      venue: 'Venue B',
      category: 'sports',
      dateTime: new Date('2026-12-21T18:00:00.000Z'),
      ticketPrice: 75,
      seatsAvailable: 80,
    });

    const updatedSameCode = await service.update(first.id, {
      eventCode: 'evt-a',
      name: 'Event A Updated',
      ticketPrice: 65,
    });
    expect(updatedSameCode.name).toBe('Event A Updated');
    expect(updatedSameCode.ticketPrice).toBe(65);
    expect(updatedSameCode.eventCode).toBe('EVT-A');

    await expect(service.update(first.id, { eventCode: 'EVT-B' })).rejects.toBeInstanceOf(
      ConflictError,
    );
    await expect(service.update('non-existent', { name: 'X' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('deletes an existing event and throws NotFoundError for unknown id', async () => {
    const { service } = createTestEventService();

    const created = await service.create({
      eventCode: 'EVT-DEL',
      name: 'Deletable Event',
      venue: 'Hall',
      category: 'theatre',
      dateTime: new Date('2026-12-20T18:00:00.000Z'),
      ticketPrice: 30,
      seatsAvailable: 20,
    });

    await service.delete(created.id);
    expect(await service.listUpcoming({ includePast: true })).toEqual([]);
    await expect(service.delete('missing-id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('adds seats for valid whole numbers >= 1 and rejects 0, negative, decimals, or unknown id', async () => {
    const { service } = createTestEventService();

    const created = await service.create({
      eventCode: 'EVT-SEATS',
      name: 'Seat Event',
      venue: 'Arena',
      category: 'sports',
      dateTime: new Date('2026-12-20T18:00:00.000Z'),
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    const updated = await service.addSeats(created.id, 50);
    expect(updated.seatsAvailable).toBe(60);

    await expect(service.addSeats(created.id, 0)).rejects.toBeInstanceOf(ValidationError);
    await expect(service.addSeats(created.id, -5)).rejects.toBeInstanceOf(ValidationError);
    await expect(service.addSeats(created.id, 2.5)).rejects.toBeInstanceOf(ValidationError);
    await expect(service.addSeats('missing-id', 10)).rejects.toBeInstanceOf(NotFoundError);
  });
});
