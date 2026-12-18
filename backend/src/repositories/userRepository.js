import { User } from '../models/User.js';

export const userRepository = {
  async findByEmail(email, { includePassword = false } = {}) {
    const query = User.findOne({ email: email.toLowerCase() });
    if (includePassword) {
      query.select('+passwordHash');
    }
    return query.exec();
  },

  async findById(id) {
    return User.findById(id).lean().exec();
  },

  async create({ name, email, passwordHash, role = 'user' }) {
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
    });
    return user.toJSON();
  },
};
