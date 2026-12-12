import { AlertCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { eventsApi } from '../api/events.api';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminEventModal } from '../components/AdminEventModal';
import { useToast } from '../context/ToastContext';
import { EventItem } from '../types';
import { formatCurrency, formatEventDateTime, isEventStarted } from '../utils/format';

export function AdminDashboardPage() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [includePast, setIncludePast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [eventModalState, setEventModalState] = useState<{ open: boolean; event: EventItem | null }>(
    { open: false, event: null },
  );
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadEvents = useCallback(async (withPast: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.list({ includePast: withPast });
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(includePast);
  }, [includePast, loadEvents]);

  const handleSaved = (saved: EventItem, isEdit: boolean) => {
    setEvents((prev) =>
      isEdit ? prev.map((ev) => (ev.id === saved.id ? saved : ev)) : [...prev, saved],
    );
    setEventModalState({ open: false, event: null });
    showToast(isEdit ? `Updated ${saved.name}` : `Created ${saved.name}`);
  };

  const handleSeatsUpdated = (updated: EventItem) => {
    setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
    setSeatsEvent(null);
    showToast(`Updated seats for ${updated.name} (${updated.seatsAvailable} available)`);
  };

  const handleDelete = async (eventId: string) => {
    try {
      await eventsApi.delete(eventId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      setConfirmDeleteId(null);
      showToast('Event deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete event', 'error');
    }
  };

  const upcomingCount = events.filter((ev) => !isEventStarted(ev.dateTime)).length;
  const soldOutCount = events.filter((ev) => ev.seatsAvailable === 0).length;
  const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E6E2D8] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]">
            Admin Studio
          </h1>
          <p className="text-sm text-[#57534E]">
            Create events, adjust details, add seat capacity, and manage inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#18181B] cursor-pointer">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
              className="accent-[#C2410C]"
            />
            Include Past Events
          </label>

          <button
            type="button"
            onClick={() => setEventModalState({ open: true, event: null })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#27272A] transition-colors cursor-pointer"
          >
            <Plus size={16} strokeWidth={1.75} />
            New Event
          </button>
        </div>
      </div>

      {/* Hairline-separated KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6E2D8] rounded-xl border border-[#E6E2D8] bg-white">
        {[
          { label: 'Listed Events', value: events.length },
          { label: 'Upcoming', value: upcomingCount },
          { label: 'Open Seats', value: totalSeats },
          { label: 'Sold Out', value: soldOutCount },
        ].map((kpi) => (
          <div key={kpi.label} className="p-4">
            <span className="block text-xs text-[#78716C]">{kpi.label}</span>
            <span className="mt-1 block font-mono text-2xl font-bold text-[#18181B] tabular-nums">
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void loadEvents(includePast)}
            className="rounded-lg border border-[#FECACA] bg-white px-3 py-1 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-[#E6E2D8] bg-[#F4F2EC]/70" />
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D4CFC3] bg-white p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[#18181B]">No events found</p>
          <p className="text-sm text-[#57534E]">Create your first event to start selling tickets.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E6E2D8] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E6E2D8] bg-[#FAF9F6] text-xs uppercase text-[#78716C]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Event</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Schedule &amp; Venue</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Seats</th>
                  <th className="py-3 px-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8]">
                {events.map((event) => {
                  const past = isEventStarted(event.dateTime);
                  const isConfirmingDelete = confirmDeleteId === event.id;
                  return (
                    <tr key={event.id} className={past ? 'bg-[#FAF9F6]/60 text-[#57534E]' : ''}>
                      <td className="py-3.5 px-4">
                        <span className="block font-mono text-xs text-[#78716C]">
                          {event.eventCode} {past ? '· Past' : ''}
                        </span>
                        <span className="font-semibold text-[#18181B]">{event.name}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="rounded-md border border-[#E6E2D8] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium capitalize text-[#57534E]">
                          {event.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#57534E]">
                        <div className="font-medium text-[#18181B]">
                          {formatEventDateTime(event.dateTime)}
                        </div>
                        <div>{event.venue}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#18181B] tabular-nums">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#18181B] tabular-nums">
                        {event.seatsAvailable}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSeatsEvent(event)}
                            className="rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#18181B] hover:border-[#D4CFC3] cursor-pointer"
                          >
                            + Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setEventModalState({ open: true, event })}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B] hover:border-[#D4CFC3] cursor-pointer"
                          >
                            <Pencil size={12} strokeWidth={1.75} />
                            Edit
                          </button>
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleDelete(event.id)}
                                className="rounded-lg bg-[#991B1B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#7F1D1D] cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#E6E2D8] bg-white px-2 py-1 text-xs font-medium text-[#57534E] cursor-pointer"
                              >
                                Keep
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 size={12} strokeWidth={1.75} />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {eventModalState.open && (
        <AdminEventModal
          event={eventModalState.event}
          onClose={() => setEventModalState({ open: false, event: null })}
          onSaved={handleSaved}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onUpdated={handleSeatsUpdated}
        />
      )}
    </div>
  );
}
