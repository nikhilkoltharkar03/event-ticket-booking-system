import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../src/api/bookings.api';
import { ToastProvider } from '../src/context/ToastContext';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { BookingItem } from '../src/types';

vi.mock('../src/api/bookings.api', () => ({
  bookingsApi: {
    getMyBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();
const pastIso = new Date(Date.now() - 2 * 86400000).toISOString();

const sampleBookings: BookingItem[] = [
  {
    id: 'bk-confirm-upcoming',
    userId: 'u1',
    eventId: 'e1',
    tickets: 2,
    totalPrice: 99.98,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 'e1',
      eventCode: 'CONC-01',
      name: 'Upcoming Symphony',
      venue: 'Mumbai Jio Garden',
      category: 'concert',
      dateTime: futureIso,
      ticketPrice: 49.99,
      seatsAvailable: 148,
    },
  },
  {
    id: 'bk-already-cancelled',
    userId: 'u1',
    eventId: 'e2',
    tickets: 1,
    totalPrice: 129,
    bookedAt: new Date().toISOString(),
    status: 'cancelled',
    event: {
      id: 'e2',
      eventCode: 'CONF-02',
      name: 'Cancelled Summit Pass',
      venue: 'Ahmedabad Center',
      category: 'conference',
      dateTime: futureIso,
      ticketPrice: 129,
      seatsAvailable: 120,
    },
  },
  {
    id: 'bk-past-event',
    userId: 'u1',
    eventId: 'e3',
    tickets: 3,
    totalPrice: 165,
    bookedAt: pastIso,
    status: 'confirmed',
    event: {
      id: 'e3',
      eventCode: 'THT-07',
      name: 'Past Gala Performance',
      venue: 'Grand Auditorium',
      category: 'theatre',
      dateTime: pastIso,
      ticketPrice: 55,
      seatsAvailable: 40,
    },
  },
];

describe('MyBookingsPage (RTL)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue(sampleBookings);
  });

  it('shows Cancel Booking button only for confirmed upcoming bookings and cancels cleanly', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.cancel).mockResolvedValueOnce({
      ...sampleBookings[0],
      status: 'cancelled',
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <MyBookingsPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Upcoming Symphony')).toBeInTheDocument();
    expect(screen.getByText('$99.98')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

    await waitFor(() => {
      expect(bookingsApi.cancel).toHaveBeenCalledWith('bk-confirm-upcoming');
    });

    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});
