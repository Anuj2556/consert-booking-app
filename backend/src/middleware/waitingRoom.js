import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Optional queue-based waiting room verification hook.
 * When WAITING_ROOM_ENABLED=true, edge queue workers issue short-lived HMAC-signed
 * tokens (`exp.sig`) in `X-Queue-Token` so sudden 500k bursts are metered before hitting DB transactions.
 */
export function verifyWaitingRoomToken(req, _res, next) {
  if (!env.waitingRoomEnabled) {
    return next();
  }

  const token = req.headers['x-queue-token']?.toString();
  if (!token || !token.includes('.')) {
    return next(new ApiError(429, 'Waiting room admission token required', 'WAITING_ROOM_REQUIRED'));
  }

  const [expiresAtStr, signature] = token.split('.');
  const expiresAt = Number.parseInt(expiresAtStr, 10);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return next(new ApiError(429, 'Waiting room admission token expired', 'WAITING_ROOM_EXPIRED'));
  }

  const expected = crypto
    .createHmac('sha256', env.waitingRoomSecret)
    .update(expiresAtStr)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return next(new ApiError(403, 'Invalid waiting room admission token', 'WAITING_ROOM_INVALID'));
  }

  return next();
}
