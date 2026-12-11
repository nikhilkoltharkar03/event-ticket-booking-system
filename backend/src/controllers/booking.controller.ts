import { Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors';
import { BookingService } from '../services/booking.service';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  bookTickets = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const eventId = String(req.params.id);
    const { tickets } = req.body as { tickets: number };
    const booking = await this.bookingService.bookTickets(req.user.sub, eventId, tickets);
    res.status(201).json({ booking });
  };

  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const bookings = await this.bookingService.getMyBookings(req.user.sub);
    res.status(200).json({ bookings });
  };

  cancelBooking = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const bookingId = String(req.params.id);
    const booking = await this.bookingService.cancelBooking(bookingId, req.user.sub);
    res.status(200).json({ booking });
  };
}
