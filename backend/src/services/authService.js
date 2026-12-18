import bcrypt from 'bcrypt';
import { userRepository } from '../repositories/userRepository.js';
import { signAccessToken } from '../middleware/authMiddleware.js';
import { ApiError } from '../utils/apiError.js';

const BCRYPT_SALT_ROUNDS = 12;
const DUMMY_PASSWORD_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7e.bU4z4z8F5k/6X2m1S9bF9Y/0rT6S';

export const authService = {
  async register({ name, email, password }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const user = await userRepository.create({
      name,
      email,
      passwordHash,
      role: 'user',
    });

    const token = signAccessToken(user);
    return { user, token };
  },

  async login({ email, password }) {
    const userDoc = await userRepository.findByEmail(email, { includePassword: true });

    if (!userDoc) {
      // Constant-time mitigation so non-existent emails take comparable time
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
      throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(password, userDoc.passwordHash);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const user = userDoc.toJSON();
    const token = signAccessToken(user);
    return { user, token };
  },

  async getCurrentUser(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
    }
    return user;
  },
};
