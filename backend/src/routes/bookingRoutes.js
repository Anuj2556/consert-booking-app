import { Router } from 'express';
import { bookingController } from '../controllers/bookingController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { checkoutRateLimiter, holdRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { verifyWaitingRoomToken } from '../middleware/waitingRoom.js';
import {
  bookingIdParamSchema,
  checkoutSchema,
  holdSeatsSchema,
  myBookingsQuerySchema,
} from '../validators/bookingValidators.js';

const router = Router();

router.use(authenticate);

router.post('/hold', verifyWaitingRoomToken, holdRateLimiter, validate(holdSeatsSchema), bookingController.holdSeats);
router.post('/checkout', verifyWaitingRoomToken, checkoutRateLimiter, validate(checkoutSchema), bookingController.checkout);
router.get('/my-bookings', validate(myBookingsQuerySchema), bookingController.myBookings);
router.get('/:bookingId', validate(bookingIdParamSchema), bookingController.getBookingById);

export default router;
