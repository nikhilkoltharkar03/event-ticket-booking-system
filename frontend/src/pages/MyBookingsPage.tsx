import { AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/bookings.api';
import { BookingTicketCard } from '../components/BookingTicketCard';
import { useToast } from '../context/ToastContext';
import { BookingItem } from '../types';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    try {
      const updated = await bookingsApi.cancel(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      showToast(`Cancelled booking & restored ${updated.tickets} seat(s)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to cancel booking', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E6E2D8] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]">
            My Bookings
          </h1>
          <p className="text-sm text-[#57534E]">
            Your reserved ticket passes, locked booking-time pricing, and self-service cancellations.
          </p>
        </div>
        <Link
          to="/"
          className="self-start sm:self-auto rounded-lg bg-[#18181B] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#27272A] transition-colors"
        >
          Browse Events
        </Link>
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
            onClick={() => void loadBookings()}
            className="rounded-lg border border-[#FECACA] bg-white px-3 py-1 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="h-36 animate-pulse rounded-xl border border-[#E6E2D8] bg-[#F4F2EC]/70"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D4CFC3] bg-white p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#18181B]">No bookings yet</p>
          <p className="text-sm text-[#57534E]">
            Reserve tickets from upcoming events and your passes will appear here.
          </p>
          <Link
            to="/"
            className="inline-block rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#18181B] hover:border-[#D4CFC3]"
          >
            Explore Upcoming Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingTicketCard key={booking.id} booking={booking} onCancel={handleCancel} />
          ))}
        </div>
      )}
    </div>
  );
}
