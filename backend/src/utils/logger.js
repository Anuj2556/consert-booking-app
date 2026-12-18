import { env } from '../config/env.js';

const formatLog = (level, message, meta = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
  return JSON.stringify(entry);
};

export const logger = {
  info(message, meta) {
    if (!env.isTest) {
      console.log(formatLog('info', message, meta));
    }
  },
  warn(message, meta) {
    if (!env.isTest) {
      console.warn(formatLog('warn', message, meta));
    }
  },
  error(message, meta) {
    console.error(formatLog('error', message, meta));
  },
  debug(message, meta) {
    if (!env.isProduction && !env.isTest) {
      console.debug(formatLog('debug', message, meta));
    }
  },
};
