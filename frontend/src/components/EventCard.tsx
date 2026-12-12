import { Clock, MapPin } from 'lucide-react';
import { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDateTime,
  getCalendarTile,
  isEventBookable,
  isEventStarted,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const tile = getCalendarTile(event.dateTime);
  const started = isEventStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const bookable = isEventBookable(event);
  const lowSeats = !started && !soldOut && event.seatsAvailable <= 5;

  let seatBadge = (
    <span className="rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-medium text-[#166534]">
      {event.seatsAvailable} seats left
    </span>
  );
  if (started) {
    seatBadge = (
      <span className="rounded-full border border-[#E7E5E4] bg-[#F5F5F4] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
        Event Started
      </span>
    );
  } else if (soldOut) {
    seatBadge = (
      <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-medium text-[#991B1B]">
        Sold Out
      </span>
    );
  } else if (lowSeats) {
    seatBadge = (
      <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-medium text-[#92400E]">
        Only {event.seatsAvailable} seats left
      </span>
    );
  }

  const buttonLabel = started ? 'Started' : soldOut ? 'Sold Out' : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#E6E2D8] bg-white transition-colors hover:border-[#D4CFC3]">
      <div className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-2.5 py-1.5 text-center leading-tight">
              <span className="text-xs font-bold tracking-wider text-[#C2410C]">{tile.month}</span>
              <span className="font-mono text-base font-bold text-[#18181B] tabular-nums">
                {tile.day}
              </span>
            </div>
            <div>
              <span className="block font-mono text-xs font-medium text-[#78716C]">
                {event.eventCode}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#E6E2D8] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium capitalize text-[#57534E]">
                <CategoryIcon category={event.category} size={12} />
                {event.category}
              </span>
            </div>
          </div>

          {seatBadge}
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-semibold leading-snug tracking-tight text-[#18181B]">
            {event.name}
          </h2>
          <div className="space-y-1.5 text-xs sm:text-sm text-[#57534E]">
            <div className="flex items-center gap-2">
              <MapPin size={15} strokeWidth={1.75} className="shrink-0 text-[#78716C]" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={15} strokeWidth={1.75} className="shrink-0 text-[#78716C]" />
              <span>{formatEventDateTime(event.dateTime)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#E6E2D8] bg-[#FAF9F6]/60 px-5 py-3.5 rounded-b-xl">
        <div>
          <span className="block text-xs text-[#78716C]">Ticket Price</span>
          <span className="font-mono text-lg font-bold text-[#18181B] tabular-nums">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            bookable
              ? 'bg-[#18181B] text-white hover:bg-[#27272A] cursor-pointer'
              : 'border border-[#E6E2D8] bg-[#F4F2EC] text-[#78716C] cursor-not-allowed'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
