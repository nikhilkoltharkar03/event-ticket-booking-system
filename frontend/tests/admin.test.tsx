import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eventsApi } from '../src/api/events.api';
import { ToastProvider } from '../src/context/ToastContext';
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage';
import { EventItem } from '../src/types';

vi.mock('../src/api/events.api', () => ({
  eventsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addSeats: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 7 * 86400000).toISOString();

const adminEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONF-2026-02',
    name: 'Craft Summit',
    venue: 'Ahmedabad Center',
    category: 'conference',
    dateTime: futureIso,
    ticketPrice: 129,
    seatsAvailable: 100,
  },
];

describe('AdminDashboardPage (RTL)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventsApi.list).mockResolvedValue(adminEvents);
  });

  it('toggles Include Past Events, creates a new event, adds seats with +50 preset, and deletes an event', async () => {
    const user = userEvent.setup();

    const createdEvent: EventItem = {
      id: 'evt-2',
      eventCode: 'SPT-2026-09',
      name: 'Finals Night',
      venue: 'City Stadium',
      category: 'sports',
      dateTime: futureIso,
      ticketPrice: 45,
      seatsAvailable: 80,
    };
    vi.mocked(eventsApi.create).mockResolvedValueOnce(createdEvent);
    vi.mocked(eventsApi.addSeats).mockResolvedValueOnce({
      ...adminEvents[0],
      seatsAvailable: 150,
    });
    vi.mocked(eventsApi.delete).mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter>
        <ToastProvider>
          <AdminDashboardPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Craft Summit')).toBeInTheDocument();

    // Toggle includePast
    await user.click(screen.getByLabelText(/include past events/i));
    await waitFor(() => {
      expect(eventsApi.list).toHaveBeenCalledWith({ includePast: true });
    });

    // Create event
    await user.click(screen.getByRole('button', { name: /new event/i }));
    const createDialog = screen.getByRole('dialog');
    await user.type(within(createDialog).getByLabelText(/event code/i), 'SPT-2026-09');
    await user.type(within(createDialog).getByLabelText(/event name/i), 'Finals Night');
    await user.type(within(createDialog).getByLabelText(/venue/i), 'City Stadium');
    await user.selectOptions(within(createDialog).getByLabelText(/category/i), 'sports');
    await user.clear(within(createDialog).getByLabelText(/ticket price/i));
    await user.type(within(createDialog).getByLabelText(/ticket price/i), '45');
    await user.clear(within(createDialog).getByLabelText(/seats available/i));
    await user.type(within(createDialog).getByLabelText(/seats available/i), '80');
    await user.click(within(createDialog).getByRole('button', { name: /save event/i }));

    await waitFor(() => {
      expect(eventsApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'SPT-2026-09',
          name: 'Finals Night',
          venue: 'City Stadium',
          category: 'sports',
          ticketPrice: 45,
          seatsAvailable: 80,
        }),
      );
    });
    expect(await screen.findByText('Finals Night')).toBeInTheDocument();

    // Add +50 seats to Craft Summit
    const summitRow = screen.getByText('Craft Summit').closest('tr')!;
    await user.click(within(summitRow).getByRole('button', { name: /\+ seats/i }));
    const seatsDialog = screen.getByRole('dialog');
    await user.click(within(seatsDialog).getByRole('button', { name: /\+50/i }));
    await user.click(within(seatsDialog).getByRole('button', { name: /^add seats$/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith('evt-1', 50);
    });

    // Delete Finals Night with inline confirm
    const finalsRow = screen.getByText('Finals Night').closest('tr')!;
    await user.click(within(finalsRow).getByRole('button', { name: /delete/i }));
    await user.click(within(finalsRow).getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(eventsApi.delete).toHaveBeenCalledWith('evt-2');
    });
    expect(screen.queryByText('Finals Night')).not.toBeInTheDocument();
  });
});
