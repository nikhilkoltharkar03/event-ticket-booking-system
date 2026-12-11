import { Prisma, PrismaClient } from '@prisma/client';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput,
} from '../domain/interfaces';
import { EventRecord } from '../domain/types';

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
    const where: Prisma.EventWhereInput = {};
    const dateFilter: Prisma.DateTimeFilter = {};
    const priceFilter: Prisma.FloatFilter = {};

    if (options?.after) {
      dateFilter.gt = options.after;
    }
    if (filters.startDate) {
      dateFilter.gte =
        options?.after && options.after >= filters.startDate ? undefined : filters.startDate;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }
    if (Object.values(dateFilter).some((v) => v !== undefined)) {
      where.dateTime = dateFilter;
    }

    if (filters.minPrice !== undefined) {
      priceFilter.gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      priceFilter.lte = filters.maxPrice;
    }
    if (Object.values(priceFilter).some((v) => v !== undefined)) {
      where.ticketPrice = priceFilter;
    }

    if (filters.category) {
      where.category = filters.category;
    }

    const candidates = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });

    const nameTerm = filters.name?.toLowerCase();
    const venueTerm = filters.venue?.toLowerCase();

    return candidates.filter((event) => {
      if (nameTerm && !event.name.toLowerCase().includes(nameTerm)) {
        return false;
      }
      if (venueTerm && !event.venue.toLowerCase().includes(venueTerm)) {
        return false;
      }
      return true;
    });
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
