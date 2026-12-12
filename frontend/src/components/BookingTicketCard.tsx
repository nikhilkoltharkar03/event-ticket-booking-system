import { Calendar, Clock, MapPin } from 'lucide-react';
import { useState } from 'react';
import { BookingItem } from '../types';
import {
  formatCurrency,
  formatEventDateTime,
  isBookingCancellable,
  isEventStarted,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface BookingTicketCardProps {
  booking: BookingItem;
  onCancel: (bookingId: string) => Promise<void>;
}

export function BookingTicketCard({ booking, onCancel }: BookingTicketCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const cancellable = isBookingCancellable(booking);
  const started = isEventStarted(booking.event.dateTime);

  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await onCancel(booking.id);
      setConfirming(false);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <article className="grid grid-cols-1 md:grid-cols-12 rounded-xl border border-[#E6E2D8] bg-white overflow-hidden">
      <div className="md:col-span-8 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-medium text-[#78716C]">
              {booking.event.eventCode}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E6E2D8] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium capitalize text-[#57534E]">
              <CategoryIcon category={booking.event.category} size={12} />
              {booking.event.category}
            </span>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              booking.status === 'confirmed'
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
            }`}
          >
            {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>

        <h2 className="text-lg font-semibold tracking-tight text-[#18181B]">
          {booking.event.name}
        </h2>

        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#57534E]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={14} strokeWidth={1.75} className="text-[#78716C]" />
            {booking.event.venue}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={14} strokeWidth={1.75} className="text-[#78716C]" />
            {formatEventDateTime(booking.event.dateTime)}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#78716C]">
            <Clock size={13} strokeWidth={1.75} />
            Booked {formatEventDateTime(booking.bookedAt)}
          </span>
        </div>
      </div>

      <div className="md:col-span-4 flex flex-col justify-between gap-4 border-t md:border-t-0 md:border-l border-dashed border-[#E6E2D8] bg-[#FAF9F6]/70 p-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="block text-xs text-[#78716C]">Tickets</span>
            <span className="font-mono text-base font-bold text-[#18181B] tabular-nums">
              {booking.tickets}x
            </span>
          </div>
          <div className="text-right">
            <span className="block text-xs text-[#78716C]">Total Paid</span>
            <span className="font-mono text-lg font-bold text-[#18181B] tabular-nums">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>
        </div>

        {cancellable ? (
          confirming ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="flex-1 rounded-lg bg-[#991B1B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#7F1D1D] disabled:opacity-50 cursor-pointer"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F4F2EC] cursor-pointer"
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="w-full rounded-lg border border-[#FECACA] bg-white px-3 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            >
              Cancel Booking
            </button>
          )
        ) : (
          <p className="text-center text-xs text-[#78716C]">
            {booking.status === 'cancelled'
              ? 'Seats returned to event inventory'
              : started
                ? 'Event has already started'
                : 'Cancellation unavailable'}
          </p>
        )}
      </div>
    </article>
  );
}
