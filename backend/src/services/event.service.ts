import { ConflictError, NotFoundError, ValidationError } from '../domain/errors';
import {
  CreateEventInput,
  EventSearchFilters,
  IClock,
  IEventRepository,
  UpdateEventInput,
} from '../domain/interfaces';
import { roundCurrency } from '../domain/money';
import { EventRecord } from '../domain/types';

/**
 * Encapsulates event creation, discovery, search, updates, deletion, and seat additions.
 */
export class EventService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly clock: IClock,
  ) {}

  async create(input: CreateEventInput): Promise<EventRecord> {
    const normalizedCode = input.eventCode.trim().toUpperCase();
    const existing = await this.eventRepository.findByCode(normalizedCode);
    if (existing) {
      throw new ConflictError(`Event with code "${normalizedCode}" already exists`);
    }

    return this.eventRepository.create({
      eventCode: normalizedCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: input.dateTime,
      ticketPrice: roundCurrency(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
    });
  }

  async listUpcoming(options: { includePast?: boolean } = {}): Promise<EventRecord[]> {
    const after = options.includePast ? undefined : this.clock.now();
    return this.eventRepository.findAll({ after });
  }

  async search(
    filters: EventSearchFilters,
    options: { includePast?: boolean } = {},
  ): Promise<EventRecord[]> {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('minPrice cannot be greater than maxPrice');
    }

    if (
      filters.startDate !== undefined &&
      filters.endDate !== undefined &&
      filters.startDate > filters.endDate
    ) {
      throw new ValidationError('startDate cannot be after endDate');
    }

    const normalizedFilters: EventSearchFilters = {
      ...filters,
      name: filters.name?.trim() || undefined,
      venue: filters.venue?.trim() || undefined,
      category: filters.category?.trim().toLowerCase() || undefined,
    };

    const after = options.includePast ? undefined : this.clock.now();
    return this.eventRepository.search(normalizedFilters, { after });
  }

  async update(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updateData: UpdateEventInput = { ...input };

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim().toUpperCase();
      if (normalizedCode !== existing.eventCode) {
        const duplicate = await this.eventRepository.findByCode(normalizedCode);
        if (duplicate && duplicate.id !== id) {
          throw new ConflictError(`Event with code "${normalizedCode}" already exists`);
        }
      }
      updateData.eventCode = normalizedCode;
    }

    if (input.name !== undefined) {
      updateData.name = input.name.trim();
    }
    if (input.venue !== undefined) {
      updateData.venue = input.venue.trim();
    }
    if (input.category !== undefined) {
      updateData.category = input.category.trim().toLowerCase();
    }
    if (input.ticketPrice !== undefined) {
      updateData.ticketPrice = roundCurrency(input.ticketPrice);
    }

    return this.eventRepository.update(id, updateData);
  }

  async delete(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }

    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    return this.eventRepository.addSeats(id, seats);
  }
}
