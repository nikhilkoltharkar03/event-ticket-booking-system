import { describe, expect, it } from 'vitest';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../src/domain/errors';
import { IPasswordHasher, ITokenService, IUserRepository } from '../../src/domain/interfaces';
import { AuthTokenPayload, UserRecord, UserRole } from '../../src/domain/types';
import { AuthService } from '../../src/services/auth.service';

class InMemoryUserRepository implements IUserRepository {
  private users: UserRecord[] = [];
  private sequence = 1;

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
  }): Promise<UserRecord> {
    const now = new Date();
    const record: UserRecord = {
      id: `user-${this.sequence++}`,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(record);
    return record;
  }
}

class FakePasswordHasher implements IPasswordHasher {
  async hash(plainText: string): Promise<string> {
    return `hashed:${plainText}`;
  }

  async compare(plainText: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plainText}`;
  }
}

class FakeTokenService implements ITokenService {
  sign(payload: AuthTokenPayload): string {
    return `token:${payload.sub}:${payload.role}`;
  }

  verify(token: string): AuthTokenPayload {
    const [, sub, role] = token.split(':');
    return {
      sub,
      email: 'user@example.com',
      name: 'User',
      role: role as UserRole,
    };
  }
}

function createTestAuthService(adminInviteCode = 'SECRET-ADMIN') {
  const userRepository = new InMemoryUserRepository();
  const passwordHasher = new FakePasswordHasher();
  const tokenService = new FakeTokenService();
  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService,
    adminInviteCode,
  );
  return { authService, userRepository };
}

describe('AuthService (unit)', () => {
  it('registers a user with hashed password, defaults role to USER, and omits passwordHash', async () => {
    const { authService, userRepository } = createTestAuthService();

    const result = await authService.register({
      name: '  Alice Johnson  ',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(result.token).toBe('token:user-1:USER');
    expect(result.user).toEqual({
      id: 'user-1',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();

    const saved = await userRepository.findByEmail('alice@example.com');
    expect(saved?.passwordHash).toBe('hashed:Password123!');
  });

  it('normalizes email to trimmed lowercase on registration', async () => {
    const { authService } = createTestAuthService();

    const result = await authService.register({
      name: 'Alice',
      email: '  Alice@Example.COM  ',
      password: 'Password123!',
    });

    expect(result.user.email).toBe('alice@example.com');
  });

  it('rejects duplicate email case-insensitively with ConflictError (409)', async () => {
    const { authService } = createTestAuthService();

    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    await expect(
      authService.register({
        name: 'Alice Clone',
        email: '  ALICE@example.COM ',
        password: 'Password123!',
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(
      authService.register({
        name: 'Alice Clone',
        email: 'ALICE@example.com',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('assigns ADMIN role when valid adminInviteCode is provided', async () => {
    const { authService } = createTestAuthService('INCUBYTE-ADMIN');

    const result = await authService.register({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      adminInviteCode: 'INCUBYTE-ADMIN',
    });

    expect(result.user.role).toBe('ADMIN');
    expect(result.token).toBe('token:user-1:ADMIN');
  });

  it('rejects registration with ForbiddenError (403) when adminInviteCode is invalid', async () => {
    const { authService } = createTestAuthService('INCUBYTE-ADMIN');

    await expect(
      authService.register({
        name: 'Fake Admin',
        email: 'fake@example.com',
        password: 'Password123!',
        adminInviteCode: 'WRONG-CODE',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('logs in an existing user with case-insensitive email and returns token + user', async () => {
    const { authService } = createTestAuthService();

    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'MySecretPassword',
    });

    const loginResult = await authService.login({
      email: '  BOB@Example.com ',
      password: 'MySecretPassword',
    });

    expect(loginResult.token).toBe('token:user-1:USER');
    expect(loginResult.user).toEqual({
      id: 'user-1',
      name: 'Bob',
      email: 'bob@example.com',
      role: 'USER',
    });
  });

  it('rejects login with UnauthorizedError for unknown email', async () => {
    const { authService } = createTestAuthService();

    await expect(
      authService.login({
        email: 'nobody@example.com',
        password: 'Password123!',
      }),
    ).rejects.toMatchObject({
      statusCode: 401,
      message: 'Invalid email or password',
    });
    await expect(
      authService.login({
        email: 'nobody@example.com',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('rejects login with UnauthorizedError for wrong password', async () => {
    const { authService } = createTestAuthService();

    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'CorrectPassword',
    });

    await expect(
      authService.login({
        email: 'bob@example.com',
        password: 'WrongPassword',
      }),
    ).rejects.toMatchObject({
      statusCode: 401,
      message: 'Invalid email or password',
    });
  });
});
