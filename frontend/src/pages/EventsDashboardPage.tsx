import { AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { eventsApi } from '../api/events.api';
import { BookTicketModal } from '../components/BookTicketModal';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { useToast } from '../context/ToastContext';
import { BookingItem, EventItem, EventSearchParams } from '../types';

const INITIAL_FILTERS: EventSearchParams = {
  category: 'all',
  name: '',
  venue: '',
  minPrice: '',
  maxPrice: '',
  startDate: '',
  endDate: '',
};

function hasAnyFilter(filters: EventSearchParams): boolean {
  return Boolean(
    (filters.category && filters.category !== 'all') ||
      filters.name?.trim() ||
      filters.venue?.trim() ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.startDate ||
      filters.endDate,
  );
}

export function EventsDashboardPage() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = hasAnyFilter(activeFilters)
        ? await eventsApi.search(activeFilters)
        : await eventsApi.list();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(filters);
  }, [filters, loadEvents]);

  const handleBooked = (booking: BookingItem) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.eventId
          ? { ...ev, seatsAvailable: booking.event.seatsAvailable }
          : ev,
      ),
    );
    setSelectedEvent(null);
    showToast(`Confirmed ${booking.tickets} ticket(s) for ${booking.event.name}`);
  };

  const totalSeatsOpen = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E6E2D8] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]">
            Upcoming Events
          </h1>
          <p className="text-sm text-[#57534E]">
            Browse scheduled concerts, conferences, sports fixtures, and theatre performances.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs sm:text-sm text-[#57534E]">
          <div>
            <span className="font-mono font-bold text-[#18181B] tabular-nums">{events.length}</span>{' '}
            listed
          </div>
          <span className="h-4 w-px bg-[#E6E2D8]" aria-hidden="true" />
          <div>
            <span className="font-mono font-bold text-[#18181B] tabular-nums">
              {totalSeatsOpen}
            </span>{' '}
            seats open
          </div>
        </div>
      </div>

      <SearchFilters
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(INITIAL_FILTERS)}
      />

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} strokeWidth={1.75} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadEvents(filters)}
            className="rounded-lg border border-[#FECACA] bg-white px-3 py-1 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-64 animate-pulse rounded-xl border border-[#E6E2D8] bg-[#F4F2EC]/70"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D4CFC3] bg-white p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#18181B]">No upcoming events match</p>
          <p className="text-sm text-[#57534E]">
            Try widening your price or date filters to see more scheduled events.
          </p>
          {hasAnyFilter(filters) && (
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#18181B] hover:border-[#D4CFC3] cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
