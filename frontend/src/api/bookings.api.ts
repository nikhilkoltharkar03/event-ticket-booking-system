import { BookingItem } from '../types';
import { apiRequest } from './client';

export const bookingsApi = {
  async book(eventId: string, tickets: number): Promise<BookingItem> {
    const data = await apiRequest<{ booking: BookingItem }>(`/api/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
    return data.booking;
  },

  async getMyBookings(): Promise<BookingItem[]> {
    const data = await apiRequest<{ bookings: BookingItem[] }>('/api/bookings/me');
    return data.bookings;
  },

  async cancel(bookingId: string): Promise<BookingItem> {
    const data = await apiRequest<{ booking: BookingItem }>(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
    return data.booking;
  },
};
