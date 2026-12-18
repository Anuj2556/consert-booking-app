import { authService } from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const authController = {
  async register(req, res, next) {
    try {
      const { name, email, password } = req.validated.body;
      const result = await authService.register({ name, email, password });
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
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Login successful',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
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
