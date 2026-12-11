import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../domain/errors';
import { IBookingRepository, IClock, IEventRepository } from '../domain/interfaces';
import { calculateTotalPrice } from '../domain/money';
import { BookingWithEvent } from '../domain/types';

/**
 * Enforces ticket booking and cancellation business rules using atomic repository operations.
 */
export class BookingService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly bookingRepository: IBookingRepository,
    private readonly clock: IClock,
  ) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Ticket count must be a whole number of at least 1');
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    const now = this.clock.now();
    if (event.dateTime <= now) {
      throw new ValidationError('Cannot book tickets for an event that has already started or passed');
    }

    if (tickets > event.seatsAvailable) {
      throw new ConflictError('Not enough seats available for this event');
    }

    const totalPrice = calculateTotalPrice(event.ticketPrice, tickets);

    return this.bookingRepository.createBookingWithSeatDecrement({
      userId,
      eventId,
      tickets,
      totalPrice,
      bookedAt: now,
    });
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingWithEvent> {
    const booking = await this.bookingRepository.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('Only the user who made this booking can cancel it');
    }

    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking has already been cancelled');
    }

    if (booking.event.dateTime <= this.clock.now()) {
      throw new ValidationError('Cannot cancel a booking after the event has started');
    }

    return this.bookingRepository.cancelBookingWithSeatRestore({
      bookingId: booking.id,
      eventId: booking.eventId,
      tickets: booking.tickets,
    });
  }
}
