import dotenv from 'dotenv';

dotenv.config();

const parseIntEnv = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const parseBoolEnv = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return value === 'true' || value === '1';
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: parseIntEnv(process.env.PORT, 5000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  trustProxy: parseBoolEnv(process.env.TRUST_PROXY, false),
  overloadMaxInflight: parseIntEnv(process.env.OVERLOAD_MAX_INFLIGHT, 2000),

  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/concert_booking?replicaSet=rs0',
  mongoMaxPoolSize: parseIntEnv(process.env.MONGODB_MAX_POOL_SIZE, 100),
  mongoMinPoolSize: parseIntEnv(process.env.MONGODB_MIN_POOL_SIZE, 10),

  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret-key-do-not-use-in-prod' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  holdDurationSeconds: parseIntEnv(process.env.HOLD_DURATION_SECONDS, 300),
  maxSeatsPerBooking: parseIntEnv(process.env.MAX_SEATS_PER_BOOKING, 6),
  holdCleanupIntervalMs: parseIntEnv(process.env.HOLD_CLEANUP_INTERVAL_MS, 5000),
  paymentSimulationDelayMs: parseIntEnv(process.env.PAYMENT_SIMULATION_DELAY_MS, 50),

  rateLimitWindowMs: parseIntEnv(process.env.RATE_LIMIT_WINDOW_MS, 60000),
  rateLimitAuthMax: parseIntEnv(process.env.RATE_LIMIT_AUTH_MAX, 20),
  rateLimitHoldMax: parseIntEnv(process.env.RATE_LIMIT_HOLD_MAX, 30),
  rateLimitCheckoutMax: parseIntEnv(process.env.RATE_LIMIT_CHECKOUT_MAX, 20),
  rateLimitGeneralMax: parseIntEnv(process.env.RATE_LIMIT_GENERAL_MAX, 300),

  waitingRoomEnabled: parseBoolEnv(process.env.WAITING_ROOM_ENABLED, false),
  waitingRoomSecret: process.env.WAITING_ROOM_SECRET || '',
};

export function validateEnv() {
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    throw new Error('JWT_SECRET environment variable must be set and at least 16 characters long.');
  }
  if (env.waitingRoomEnabled && !env.waitingRoomSecret) {
    throw new Error('WAITING_ROOM_SECRET must be configured when WAITING_ROOM_ENABLED=true.');
  }
}
