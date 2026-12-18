import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearTestDb,
  createUserAndToken,
  setupTestEnv,
  teardownTestEnv,
} from './setup.js';

describe('Authentication & Authorization', () => {
  let app;

  beforeAll(async () => {
    app = await setupTestEnv();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await teardownTestEnv();
  });

  it('registers a new user, hashes password, and never returns passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Singer',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects mass assignment of role during registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'StrongPassword123!',
      role: 'admin',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('logs in a registered user and retrieves current profile', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'StrongPassword123!',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'StrongPassword123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.token).toBeTruthy();
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('bob@example.com');
    expect(meRes.body.data.user.passwordHash).toBeUndefined();
  });

  it('returns generic 401 on invalid credentials and blocks unauthorized requests', async () => {
    await createUserAndToken({ email: 'carol@example.com', password: 'CorrectPassword1!' });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'carol@example.com',
      password: 'WrongPassword1!',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.code).toBe('INVALID_CREDENTIALS');

    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);
    expect(unauthMe.body.code).toBe('UNAUTHORIZED');

    const unauthHold = await request(app).post('/api/bookings/hold').send({});
    expect(unauthHold.status).toBe(401);
  });

  it('forbids non-admin users from admin-only routes', async () => {
    const { token: userToken } = await createUserAndToken({
      email: 'regular@example.com',
      role: 'user',
    });

    const res = await request(app)
      .post('/api/admin/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Unauthorized Event',
        description: 'Should fail',
        venue: 'Arena',
        city: 'Delhi',
        eventDate: new Date(Date.now() + 86400000).toISOString(),
      });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });
});
