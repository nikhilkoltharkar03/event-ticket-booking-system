import { Booking, Event, PrismaClient } from '@prisma/client';
import { ConflictError } from '../domain/errors';
import {
  CancelBookingAtomicInput,
  CreateBookingAtomicInput,
  IBookingRepository,
} from '../domain/interfaces';
import { BookingStatus, BookingWithEvent } from '../domain/types';

type BookingRowWithEvent = Booking & { event: Event };

function toBookingWithEvent(row: BookingRowWithEvent): BookingWithEvent {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: row.tickets,
    totalPrice: row.totalPrice,
    bookedAt: row.bookedAt,
    status: row.status as BookingStatus,
    event: row.event,
  };
}

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createBookingWithSeatDecrement(input: CreateBookingAtomicInput): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id: input.eventId,
          seatsAvailable: { gte: input.tickets },
        },
        data: {
          seatsAvailable: { decrement: input.tickets },
        },
      });

      if (updated.count === 0) {
        throw new ConflictError('Not enough seats available for this event');
      }

      const created = await tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          tickets: input.tickets,
          totalPrice: input.totalPrice,
          bookedAt: input.bookedAt,
          status: 'confirmed',
        },
        include: { event: true },
      });

      return toBookingWithEvent(created);
    });
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEvent | null> {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      include: { event: true },
    });

    return row ? toBookingWithEvent(row) : null;
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });

    return rows.map(toBookingWithEvent);
  }

  async cancelBookingWithSeatRestore(input: CancelBookingAtomicInput): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.booking.updateMany({
        where: {
          id: input.bookingId,
          status: 'confirmed',
        },
        data: {
          status: 'cancelled',
        },
      });

      if (updated.count === 0) {
        throw new ConflictError('Booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: input.eventId },
        data: {
          seatsAvailable: { increment: input.tickets },
        },
      });

      const refreshed = await tx.booking.findUniqueOrThrow({
        where: { id: input.bookingId },
        include: { event: true },
      });

      return toBookingWithEvent(refreshed);
    });
  }
}
