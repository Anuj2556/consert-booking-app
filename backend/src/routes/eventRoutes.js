import { Router } from 'express';
import { eventController } from '../controllers/eventController.js';
import { validate } from '../middleware/validate.js';
import {
  eventIdParamSchema,
  getEventSeatsQuerySchema,
  listEventsQuerySchema,
} from '../validators/eventValidators.js';

const router = Router();

router.get('/', validate(listEventsQuerySchema), eventController.listEvents);
router.get('/:eventId', validate(eventIdParamSchema), eventController.getEvent);
router.get('/:eventId/seats', validate(getEventSeatsQuerySchema), eventController.getEventSeats);

export default router;
