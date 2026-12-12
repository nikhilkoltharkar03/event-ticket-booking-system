import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { EventSearchParams } from '../types';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'] as const;

interface SearchFiltersProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onClear: () => void;
}

export function SearchFilters({ filters, onChange, onClear }: SearchFiltersProps) {
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const update = (patch: Partial<EventSearchParams>) => {
    onChange({ ...filters, ...patch });
  };

  const hasActiveFilters = Boolean(
    (filters.category && filters.category !== 'all') ||
      filters.name ||
      filters.venue ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.startDate ||
      filters.endDate,
  );

  return (
    <section
      aria-label="Search and filter events"
      className="rounded-xl border border-[#E6E2D8] bg-white p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
          {CATEGORIES.map((category) => {
            const active = (filters.category ?? 'all') === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => update({ category })}
                className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium capitalize transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'border border-[#E6E2D8] bg-[#FAF9F6] text-[#57534E] hover:border-[#D4CFC3] hover:text-[#18181B]'
                }`}
              >
                {category === 'all' ? 'All' : category}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#18181B] cursor-pointer"
            >
              <X size={13} strokeWidth={1.75} />
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowMobileFilters((prev) => !prev)}
            className="sm:hidden inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#18181B] cursor-pointer"
          >
            <SlidersHorizontal size={14} strokeWidth={1.75} />
            Filters
          </button>
        </div>
      </div>

      <div
        className={`${
          showMobileFilters ? 'grid' : 'hidden sm:grid'
        } grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 border-t border-[#E6E2D8] pt-4`}
      >
        <div>
          <label htmlFor="filter-name" className="block text-xs font-medium text-[#57534E] mb-1">
            Event Name
          </label>
          <div className="relative">
            <Search
              size={14}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#78716C]"
            />
            <input
              id="filter-name"
              type="text"
              placeholder="Search title..."
              value={filters.name ?? ''}
              onChange={(e) => update({ name: e.target.value })}
              className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 py-1.5 pl-8 pr-2.5 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-medium text-[#57534E] mb-1">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="City or hall..."
            value={filters.venue ?? ''}
            onChange={(e) => update({ venue: e.target.value })}
            className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-1.5 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-min-price" className="block text-xs font-medium text-[#57534E] mb-1">
            Min Price ($)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            placeholder="0"
            value={filters.minPrice ?? ''}
            onChange={(e) => update({ minPrice: e.target.value })}
            className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-1.5 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-max-price" className="block text-xs font-medium text-[#57534E] mb-1">
            Max Price ($)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            placeholder="500"
            value={filters.maxPrice ?? ''}
            onChange={(e) => update({ maxPrice: e.target.value })}
            className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-1.5 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-start-date" className="block text-xs font-medium text-[#57534E] mb-1">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => update({ startDate: e.target.value })}
            className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-1.5 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="block text-xs font-medium text-[#57534E] mb-1">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => update({ endDate: e.target.value })}
            className="w-full rounded-lg border border-[#E6E2D8] bg-[#F4F2EC]/60 px-2.5 py-1.5 text-sm text-[#18181B] focus:border-[#C2410C] focus:bg-white focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}
