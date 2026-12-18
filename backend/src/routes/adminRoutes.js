import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  adminBookingsQuerySchema,
  createEventSchema,
  eventIdParamSchema,
  generateSeatsSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../validators/eventValidators.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/events', validate(listEventsQuerySchema), adminController.listEvents);
router.post('/events', validate(createEventSchema), adminController.createEvent);
router.put('/events/:eventId', validate(updateEventSchema), adminController.updateEvent);
router.post(
  '/events/:eventId/generate-seats',
  validate(generateSeatsSchema),
  adminController.generateSeats,
);
router.get(
  '/events/:eventId/statistics',
  validate(eventIdParamSchema),
  adminController.getEventStatistics,
);
router.get('/bookings', validate(adminBookingsQuerySchema), adminController.listBookings);

export default router;
