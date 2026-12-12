import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingsApi } from '../src/api/bookings.api';
import { eventsApi } from '../src/api/events.api';
import { ToastProvider } from '../src/context/ToastContext';
import { EventsDashboardPage } from '../src/pages/EventsDashboardPage';
import { EventItem } from '../src/types';

vi.mock('../src/api/events.api', () => ({
  eventsApi: {
    list: vi.fn(),
    search: vi.fn(),
  },
}));

vi.mock('../src/api/bookings.api', () => ({
  bookingsApi: {
    book: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 7 * 86400000).toISOString();
const pastDate = new Date(Date.now() - 2 * 86400000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-open',
    eventCode: 'CONC-2026-01',
    name: 'Indie Acoustic Night',
    venue: 'Mumbai Jio Garden',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 19.99,
    seatsAvailable: 5,
  },
  {
    id: 'evt-sold',
    eventCode: 'CONC-2026-05',
    name: 'Midnight Jazz Unplugged',
    venue: 'Blue Note Lounge',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 29.99,
    seatsAvailable: 0,
  },
  {
    id: 'evt-past',
    eventCode: 'THT-2026-07',
    name: 'Started Gala',
    venue: 'Grand Hall',
    category: 'theatre',
    dateTime: pastDate,
    ticketPrice: 40,
    seatsAvailable: 20,
  },
];

describe('EventsDashboardPage & BookTicketModal (RTL)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventsApi.list).mockResolvedValue(sampleEvents);
    vi.mocked(eventsApi.search).mockResolvedValue([sampleEvents[0]]);
  });

  it('disables Book button for sold-out and started events while keeping available events enabled', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <EventsDashboardPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    const openTitle = await screen.findByText('Indie Acoustic Night');
    const openCard = openTitle.closest('article')!;
    expect(within(openCard).getByRole('button', { name: /^book$/i })).toBeEnabled();

    const soldCard = screen.getByText('Midnight Jazz Unplugged').closest('article')!;
    expect(within(soldCard).getByRole('button', { name: /sold out/i })).toBeDisabled();

    const pastCard = screen.getByText('Started Gala').closest('article')!;
    expect(within(pastCard).getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('dispatches search/filter queries when category pill and search inputs are used', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <EventsDashboardPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Indie Acoustic Night');

    await user.click(screen.getByRole('button', { name: /^conference$/i }));
    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'conference' }),
      );
    });

    await user.type(screen.getByLabelText(/event name/i), 'Acoustic');
    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Acoustic', category: 'conference' }),
      );
    });
  });

  it('opens BookTicketModal, computes live total price, submits booking, and updates remaining seats', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.book).mockResolvedValueOnce({
      id: 'bk-1',
      userId: 'u1',
      eventId: 'evt-open',
      tickets: 3,
      totalPrice: 59.97,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      event: { ...sampleEvents[0], seatsAvailable: 2 },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <EventsDashboardPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    const openCard = (await screen.findByText('Indie Acoustic Night')).closest('article')!;
    await user.click(within(openCard).getByRole('button', { name: /^book$/i }));

    const dialog = screen.getByRole('dialog');
    const incBtn = within(dialog).getByRole('button', { name: /increase tickets/i });
    await user.click(incBtn);
    await user.click(incBtn);

    expect(within(dialog).getByText('$59.97')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.book).toHaveBeenCalledWith('evt-open', 3);
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(openCard).getByText(/2 seats left/i)).toBeInTheDocument();
  });
});
