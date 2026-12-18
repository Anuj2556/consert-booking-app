import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { verifyAccessToken } from '../middleware/authMiddleware.js';
import { userRepository } from '../repositories/userRepository.js';
import { extractAuthToken } from '../utils/cookies.js';
import { logger } from '../utils/logger.js';

let ioInstance = null;

export function getIO() {
  return ioInstance;
}

function sanitizeSeatPayload(seats) {
  return seats.map((seat) => ({
    seatId: (seat.seatId || seat._id).toString(),
    section: seat.section,
    row: seat.row,
    seatNumber: seat.seatNumber,
    status: seat.status,
    holdExpiresAt: seat.status === 'HELD' ? seat.holdExpiresAt : null,
  }));
}

export async function publishSeatStatusUpdate({ eventId, eventType, seats }) {
  if (!ioInstance || !eventId || !seats || seats.length === 0) return;

  const payload = {
    eventId: eventId.toString(),
    eventType,
    seats: sanitizeSeatPayload(seats),
    updatedAt: new Date().toISOString(),
  };

  ioInstance.to(`event:${payload.eventId}`).emit('seats:updated', payload);
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authToken = extractAuthToken({
        authToken: socket.handshake.auth?.token,
        authHeader: socket.handshake.headers?.authorization,
        cookieHeader: socket.handshake.headers?.cookie,
      });

      if (!authToken) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyAccessToken(authToken);
      const user = await userRepository.findById(decoded.sub);
      if (!user) {
        return next(new Error('Authentication required'));
      }

      socket.data.user = {
        id: user._id.toString(),
        role: user.role,
      };
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    logger.info('Socket client connected', {
      socketId: socket.id,
      userId: socket.data.user?.id,
    });

    socket.on('event:join', (eventId, ack) => {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Invalid eventId' });
        return;
      }
      const room = `event:${eventId}`;
      socket.join(room);
      if (typeof ack === 'function') ack({ ok: true, room });
    });

    socket.on('event:leave', (eventId, ack) => {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Invalid eventId' });
        return;
      }
      const room = `event:${eventId}`;
      socket.leave(room);
      if (typeof ack === 'function') ack({ ok: true, room });
    });

    socket.on('disconnect', (reason) => {
      logger.debug('Socket client disconnected', { socketId: socket.id, reason });
    });
  });

  return ioInstance;
}
