import { env } from '../config/env.js';

let inflightRequests = 0;

export function getInflightRequests() {
  return inflightRequests;
}

export function overloadProtection(req, res, next) {
  if (req.path === '/api/health' || req.path === '/health') {
    return next();
  }

  if (inflightRequests >= env.overloadMaxInflight) {
    res.setHeader('Retry-After', '5');
    return res.status(503).json({
      success: false,
      message: 'Service is experiencing peak traffic. Please retry shortly.',
      code: 'SERVER_OVERLOADED',
    });
  }

  inflightRequests += 1;
  let decremented = false;
  const decrement = () => {
    if (!decremented) {
      decremented = true;
      inflightRequests = Math.max(0, inflightRequests - 1);
    }
  };

  res.on('finish', decrement);
  res.on('close', decrement);
  return next();
}
