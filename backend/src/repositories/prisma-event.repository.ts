import { PrismaClient } from '@prisma/client';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from '../domain/interfaces';
import { EventRecord } from '../domain/types';
import { buildEventSearchWhere, matchesEventTextFilters } from './event-query.builder';

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<EventRecord | null> {
    return this.prisma.event.findUnique({ where: { id } });
  }

  async findByCode(eventCode: string): Promise<EventRecord | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async findAll(options?: { after?: Date }): Promise<EventRecord[]> {
    return this.prisma.event.findMany({
      where: options?.after ? { dateTime: { gt: options.after } } : undefined,
      orderBy: { dateTime: 'asc' },
    });
  }

  async search(filters: EventSearchFilters, options?: { after?: Date }): Promise<EventRecord[]> {
    const where = buildEventSearchWhere(filters, options);
    const candidates = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });

    return candidates.filter((event) => matchesEventTextFilters(event, filters));
  }

  async create(data: CreateEventInput): Promise<EventRecord> {
    return this.prisma.event.create({ data });
  }

  async update(id: string, data: UpdateEventInput): Promise<EventRecord> {
    return this.prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    return this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }
}
