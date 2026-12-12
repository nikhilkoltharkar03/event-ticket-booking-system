import { AlertCircle, Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { bookingsApi } from '../api/bookings.api';
import { BookingItem, EventItem } from '../types';
import { calculateTotalPrice, formatCurrency, formatEventDateTime } from '../utils/format';

interface BookTicketModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: BookingItem) => void;
}

export function BookTicketModal({ event, onClose, onBooked }: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const totalPrice = calculateTotalPrice(event.ticketPrice, tickets);

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const booking = await bookingsApi.book(event.id, tickets);
      onBooked(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking');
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
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-modal-title"
        className="w-full max-w-md rounded-xl border border-[#E6E2D8] bg-white p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-medium text-[#78716C]">{event.eventCode}</span>
            <h2 id="book-modal-title" className="text-lg font-bold tracking-tight text-[#18181B]">
              {event.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              {event.venue} · {formatEventDateTime(event.dateTime)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg border border-[#E6E2D8] p-1.5 text-[#57534E] hover:text-[#18181B] cursor-pointer"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF9F6] p-4 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#57534E]">Ticket Price</span>
            <span className="font-mono font-semibold text-[#18181B] tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div>
              <span className="block text-[#57534E]">Tickets</span>
              <span className="text-xs text-[#78716C]">{event.seatsAvailable} available</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={tickets <= 1 || submitting}
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2D8] bg-white text-[#18181B] disabled:opacity-40 cursor-pointer"
              >
                <Minus size={14} strokeWidth={1.75} />
              </button>
              <span className="w-8 text-center font-mono text-sm font-bold tabular-nums">
                {tickets}
              </span>
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={tickets >= event.seatsAvailable || submitting}
                onClick={() => setTickets((prev) => Math.min(event.seatsAvailable, prev + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2D8] bg-white text-[#18181B] disabled:opacity-40 cursor-pointer"
              >
                <Plus size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#E6E2D8] pt-3">
            <span className="text-sm font-semibold text-[#18181B]">Total</span>
            <span className="font-mono text-lg font-bold text-[#18181B] tabular-nums">
              {formatCurrency(totalPrice)}
            </span>
          </div>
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

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-[#E6E2D8] bg-white px-4 py-2 text-sm font-medium text-[#18181B] hover:bg-[#F4F2EC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="rounded-lg bg-[#18181B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
