import { authService } from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';

const AUTH_COOKIE_NAME = 'access_token';
const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getCookieOptions(req) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isHttps),
    path: '/',
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
  };
}

export const authController = {
  async register(req, res, next) {
    try {
      const { name, email, password } = req.validated.body;
      const result = await authService.register({ name, email, password });
      res.cookie(AUTH_COOKIE_NAME, result.token, getCookieOptions(req));
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Registration successful',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.validated.body;
      const result = await authService.login({ email, password });
      res.cookie(AUTH_COOKIE_NAME, result.token, getCookieOptions(req));
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Login successful',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async logout(req, res) {
    const opts = getCookieOptions(req);
    delete opts.maxAge;
    res.clearCookie(AUTH_COOKIE_NAME, opts);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged out successfully',
      data: {},
    });
  },

  async me(req, res, next) {
    try {
      const user = await authService.getCurrentUser(req.user.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'User profile retrieved',
        data: { user },
      });
    } catch (err) {
      return next(err);
    }
  },
};
