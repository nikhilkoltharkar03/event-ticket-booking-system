import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createTestPrismaClient, resetDatabase } from './helpers/test-db';

describe('Auth API (integration)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp({
    prisma,
    jwtSecret: 'test-jwt-secret',
    adminInviteCode: 'TEST-ADMIN-CODE',
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a regular user in SQLite, returns 201 with JWT, and omits passwordHash', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Nikhil Koltharkar',
        email: 'Nikhil@Example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toEqual({
        id: expect.any(String),
        name: 'Nikhil Koltharkar',
        email: 'nikhil@example.com',
        role: 'USER',
      });
      expect(response.body.user.passwordHash).toBeUndefined();

      const dbUser = await prisma.user.findUnique({
        where: { email: 'nikhil@example.com' },
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe('Password123!');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'duplicate@example.com',
        password: 'Password123!',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUPLICATE@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(409);
      expect(response.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid registration input with 400 Validation Error', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    it('registers an ADMIN user when valid adminInviteCode is provided and rejects invalid code', async () => {
      const invalidRes = await request(app).post('/api/auth/register').send({
        name: 'Attacker',
        email: 'attacker@example.com',
        password: 'Password123!',
        adminInviteCode: 'WRONG-CODE',
      });
      expect(invalidRes.status).toBe(403);

      const validRes = await request(app).post('/api/auth/register').send({
        name: 'Event Admin',
        email: 'admin@example.com',
        password: 'Password123!',
        adminInviteCode: 'TEST-ADMIN-CODE',
      });
      expect(validRes.status).toBe(201);
      expect(validRes.body.user.role).toBe('ADMIN');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns 200 with JWT and user details', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'SecretPassword1',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'JANE@example.com',
        password: 'SecretPassword1',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        email: 'jane@example.com',
        name: 'Jane Doe',
        role: 'USER',
      });
    });

    it('returns 401 Unauthorized for wrong password or unknown email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'SecretPassword1',
      });

      const wrongPassword = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'WrongPassword',
      });
      expect(wrongPassword.status).toBe(401);

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'SecretPassword1',
      });
      expect(unknownEmail.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 when token is missing or invalid, and 200 with user profile when valid', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);

      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Me User',
        email: 'me@example.com',
        password: 'Password123!',
      });

      const validRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(validRes.status).toBe(200);
      expect(validRes.body.user).toMatchObject({
        email: 'me@example.com',
        name: 'Me User',
        role: 'USER',
      });
    });
  });
});
