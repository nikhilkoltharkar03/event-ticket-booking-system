import { AlertCircle, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { eventsApi } from '../api/events.api';
import { EventItem } from '../types';

interface AdminEventModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSaved: (saved: EventItem, isEdit: boolean) => void;
}

function defaultFutureLocalDateTime(): string {
  const date = new Date(Date.now() + 7 * 86400000);
  date.setMinutes(0, 0, 0);
  return date.toISOString().slice(0, 16);
}

export function AdminEventModal({ event, onClose, onSaved }: AdminEventModalProps) {
  const isEdit = Boolean(event);

  const [eventCode, setEventCode] = useState(event?.eventCode ?? '');
  const [category, setCategory] = useState(event?.category ?? 'concert');
  const [name, setName] = useState(event?.name ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [dateTime, setDateTime] = useState(
    event ? new Date(event.dateTime).toISOString().slice(0, 16) : defaultFutureLocalDateTime(),
  );
  const [ticketPrice, setTicketPrice] = useState(String(event?.ticketPrice ?? 49.99));
  const [seatsAvailable, setSeatsAvailable] = useState(String(event?.seatsAvailable ?? 100));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Ticket price must be 0 or greater');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setError('Seats available must be a whole number of 0 or greater');
      return;
    }

    const payload = {
      eventCode: eventCode.trim(),
      category,
      name: name.trim(),
      venue: venue.trim(),
      dateTime: new Date(dateTime).toISOString(),
      ticketPrice: parsedPrice,
      seatsAvailable: parsedSeats,
    };

    setSubmitting(true);
    try {
      const saved = event
        ? await eventsApi.update(event.id, payload)
        : await eventsApi.create(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-event-modal-title"
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-xl border border-[#E6E2D8] bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 id="admin-event-modal-title" className="text-lg font-bold text-[#18181B]">
            {isEdit ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg border border-[#E6E2D8] p-1.5 text-[#57534E] hover:text-[#18181B] cursor-pointer"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
          >
            <AlertCircle size={15} strokeWidth={1.75} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="event-code" className="block text-xs font-medium text-[#57534E] mb-1">
              Event Code
            </label>
            <input
              id="event-code"
              type="text"
              required
              placeholder="CONC-2026-09"
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 font-mono text-sm uppercase text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="event-category"
              className="block text-xs font-medium text-[#57534E] mb-1"
            >
              Category
            </label>
            <select
              id="event-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="event-name" className="block text-xs font-medium text-[#57534E] mb-1">
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              required
              placeholder="Software Craftsmanship Summit"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="event-venue" className="block text-xs font-medium text-[#57534E] mb-1">
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              placeholder="Ahmedabad Convention Center"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="event-datetime"
              className="block text-xs font-medium text-[#57534E] mb-1"
            >
              Date &amp; Time (UTC)
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="event-price"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Ticket Price ($)
              </label>
              <input
                id="event-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-2 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="event-seats"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Seats Available
              </label>
              <input
                id="event-seats"
                type="number"
                min="0"
                step="1"
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-2 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg border border-[#E6E2D8] bg-white px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-[#F4F2EC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#18181B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Event'}
          </button>
        </div>
      </form>
    </div>
  );
}
