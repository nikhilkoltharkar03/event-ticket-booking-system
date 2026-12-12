import { BookingItem, EventItem } from '../types';

export function formatCurrency(amount: number): string {
  return `$${Number(amount).toFixed(2)}`;
}

/**
 * Mirrors backend integer-cent multiplication to prevent floating-point drift.
 */
export function calculateTotalPrice(unitPrice: number, quantity: number): number {
  const unitCents = Math.round((unitPrice + Number.EPSILON) * 100);
  return (unitCents * quantity) / 100;
}

export function formatEventDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function getCalendarTile(iso: string): { month: string; day: string } {
  const date = new Date(iso);
  return {
    month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: date.toLocaleDateString('en-US', { day: '2-digit' }),
  };
}

export function isEventStarted(iso: string, now: Date = new Date()): boolean {
  return new Date(iso).getTime() <= now.getTime();
}

export function isEventBookable(
  event: Pick<EventItem, 'dateTime' | 'seatsAvailable'>,
  now: Date = new Date(),
): boolean {
  return event.seatsAvailable > 0 && !isEventStarted(event.dateTime, now);
}

export function isBookingCancellable(
  booking: Pick<BookingItem, 'status' | 'event'>,
  now: Date = new Date(),
): boolean {
  return booking.status === 'confirmed' && !isEventStarted(booking.event.dateTime, now);
}
