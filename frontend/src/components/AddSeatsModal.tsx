import { AlertCircle, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { eventsApi } from '../api/events.api';
import { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onUpdated: (updated: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onUpdated }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('25');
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

    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError('Seats to add must be a whole number of at least 1');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await eventsApi.addSeats(event.id, parsed);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats');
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
        aria-labelledby="add-seats-modal-title"
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-xl border border-[#E6E2D8] bg-white p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="add-seats-modal-title" className="text-base font-bold text-[#18181B]">
              Add Seats
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              {event.name} · Currently {event.seatsAvailable} available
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

        <div className="grid grid-cols-3 gap-2">
          {[10, 25, 50].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setSeats(String(preset))}
              className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                seats === String(preset)
                  ? 'border-[#18181B] bg-[#18181B] text-white'
                  : 'border-[#E6E2D8] bg-[#FAF9F6] text-[#18181B] hover:border-[#D4CFC3]'
              }`}
            >
              +{preset}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="add-seats-count" className="block text-xs font-medium text-[#57534E] mb-1">
            Seats to Add
          </label>
          <input
            id="add-seats-count"
            type="number"
            min="1"
            step="1"
            required
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-3 py-2 font-mono text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
          />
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
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg border border-[#E6E2D8] bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#18181B] hover:bg-[#F4F2EC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#18181B] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Updating...' : 'Add Seats'}
          </button>
        </div>
      </form>
    </div>
  );
}
