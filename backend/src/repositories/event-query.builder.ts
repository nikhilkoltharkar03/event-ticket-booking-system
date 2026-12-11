import { Prisma } from '@prisma/client';
import { EventSearchFilters } from '../domain/interfaces';
import { EventRecord } from '../domain/types';

/**
 * Builds the Prisma `where` clause for event search queries (date, price, category).
 */
export function buildEventSearchWhere(
  filters: EventSearchFilters,
  options?: { after?: Date },
): Prisma.EventWhereInput {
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
  if (Object.values(dateFilter).some((value) => value !== undefined)) {
    where.dateTime = dateFilter;
  }

  if (filters.minPrice !== undefined) {
    priceFilter.gte = filters.minPrice;
  }
  if (filters.maxPrice !== undefined) {
    priceFilter.lte = filters.maxPrice;
  }
  if (Object.values(priceFilter).some((value) => value !== undefined)) {
    where.ticketPrice = priceFilter;
  }

  if (filters.category) {
    where.category = filters.category;
  }

  return where;
}

/**
 * Applies portable case-insensitive substring matching for name and venue across SQLite and PostgreSQL.
 */
export function matchesEventTextFilters(
  event: EventRecord,
  filters: EventSearchFilters,
): boolean {
  const nameTerm = filters.name?.toLowerCase();
  if (nameTerm && !event.name.toLowerCase().includes(nameTerm)) {
    return false;
  }

  const venueTerm = filters.venue?.toLowerCase();
  if (venueTerm && !event.venue.toLowerCase().includes(venueTerm)) {
    return false;
  }

  return true;
}
