import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { userRepository } from '../repositories/userRepository.js';

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );
}

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new ApiError(401, 'Invalid or expired authentication token', 'INVALID_TOKEN'));
    }

    const user = await userRepository.findById(payload.sub);
    if (!user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient permissions', 'FORBIDDEN'));
    }
    return next();
  };
}
