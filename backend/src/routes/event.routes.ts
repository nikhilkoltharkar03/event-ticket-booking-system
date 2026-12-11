import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { requireAdmin } from '../middlewares/auth.middleware';
import { validateBody, validateQuery } from '../middlewares/validate.middleware';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

export function createEventRouter(
  controller: EventController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.use(authenticate);

  // Register /search before /:id so Express never treats "search" as an event ID.
  router.get('/search', validateQuery(searchEventsQuerySchema), controller.search);
  router.get('/', controller.list);

  router.post('/', requireAdmin, validateBody(createEventSchema), controller.create);
  router.put('/:id', requireAdmin, validateBody(updateEventSchema), controller.update);
  router.delete('/:id', requireAdmin, controller.delete);
  router.post('/:id/add-seats', requireAdmin, validateBody(addSeatsSchema), controller.addSeats);

  return router;
}
