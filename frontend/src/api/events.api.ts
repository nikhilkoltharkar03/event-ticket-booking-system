import {
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  UpdateEventPayload,
} from '../types';
import { apiRequest } from './client';

export const eventsApi = {
  async list(options: { includePast?: boolean } = {}): Promise<EventItem[]> {
    const query = options.includePast ? '?includePast=true' : '';
    const data = await apiRequest<{ events: EventItem[] }>(`/api/events${query}`);
    return data.events;
  },

  async search(params: EventSearchParams): Promise<EventItem[]> {
    const searchParams = new URLSearchParams();
    if (params.name?.trim()) searchParams.set('name', params.name.trim());
    if (params.venue?.trim()) searchParams.set('venue', params.venue.trim());
    if (params.category && params.category !== 'all') searchParams.set('category', params.category);
    if (params.startDate) searchParams.set('startDate', new Date(params.startDate).toISOString());
    if (params.endDate) {
      const end = new Date(params.endDate);
      end.setUTCHours(23, 59, 59, 999);
      searchParams.set('endDate', end.toISOString());
    }
    if (params.minPrice !== undefined && params.minPrice !== '') {
      searchParams.set('minPrice', params.minPrice);
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      searchParams.set('maxPrice', params.maxPrice);
    }
    if (params.includePast) {
      searchParams.set('includePast', 'true');
    }

    const qs = searchParams.toString();
    const path = qs ? `/api/events/search?${qs}` : '/api/events';
    const data = await apiRequest<{ events: EventItem[] }>(path);
    return data.events;
  },

  async create(payload: CreateEventPayload): Promise<EventItem> {
    const data = await apiRequest<{ event: EventItem }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.event;
  },

  async update(id: string, payload: UpdateEventPayload): Promise<EventItem> {
    const data = await apiRequest<{ event: EventItem }>(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.event;
  },

  async delete(id: string): Promise<void> {
    await apiRequest<{ message: string }>(`/api/events/${id}`, {
      method: 'DELETE',
    });
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const data = await apiRequest<{ event: EventItem }>(`/api/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
    return data.event;
  },
};
