import { Request, Response } from 'express';
import { CreateEventInput, UpdateEventInput } from '../domain/interfaces';
import { EventService } from '../services/event.service';
import { SearchEventsQuery } from '../validators/event.validator';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.create(req.body as CreateEventInput);
    res.status(201).json({ event });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const includePast = req.query.includePast === 'true';
    const events = await this.eventService.listUpcoming({ includePast });
    res.status(200).json({ events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const query = (req.validatedQuery ?? {}) as SearchEventsQuery;
    const includePast = query.includePast === 'true';

    const events = await this.eventService.search(
      {
        name: query.name,
        venue: query.venue,
        category: query.category,
        startDate: query.startDate,
        endDate: query.endDate,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
      },
      { includePast },
    );

    res.status(200).json({ events });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const eventId = String(req.params.id);
    const event = await this.eventService.update(eventId, req.body as UpdateEventInput);
    res.status(200).json({ event });
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const eventId = String(req.params.id);
    await this.eventService.delete(eventId);
    res.status(200).json({ message: 'Event deleted successfully' });
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const eventId = String(req.params.id);
    const { seats } = req.body as { seats: number };
    const event = await this.eventService.addSeats(eventId, seats);
    res.status(200).json({ event });
  };
}
