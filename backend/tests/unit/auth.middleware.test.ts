import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, UnauthorizedError } from '../../src/domain/errors';
import { ITokenService } from '../../src/domain/interfaces';
import { AuthTokenPayload } from '../../src/domain/types';
import {
  createAuthenticateMiddleware,
  requireAdmin,
} from '../../src/middlewares/auth.middleware';

describe('Auth Middlewares (unit)', () => {
  const validPayload: AuthTokenPayload = {
    sub: 'user-1',
    email: 'user@example.com',
    name: 'Test User',
    role: 'USER',
  };

  const mockTokenService: ITokenService = {
    sign: () => 'signed-token',
    verify: (token: string) => {
      if (token === 'valid-token') {
        return validPayload;
      }
      throw new UnauthorizedError('Invalid or expired token');
    },
  };

  it('calls next with UnauthorizedError when Authorization header is missing', () => {
    const authenticate = createAuthenticateMiddleware(mockTokenService);
    const req = { headers: {} } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect((next as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('calls next with UnauthorizedError when Authorization header does not use Bearer scheme', () => {
    const authenticate = createAuthenticateMiddleware(mockTokenService);
    const req = { headers: { authorization: 'Basic abc123' } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect((next as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('calls next with UnauthorizedError when token verification fails', () => {
    const authenticate = createAuthenticateMiddleware(mockTokenService);
    const req = { headers: { authorization: 'Bearer bad-token' } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect((next as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('attaches decoded user to req.user and calls next() when Bearer token is valid', () => {
    const authenticate = createAuthenticateMiddleware(mockTokenService);
    const req = { headers: { authorization: 'Bearer valid-token' } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(req.user).toEqual(validPayload);
    expect(next).toHaveBeenCalledWith();
  });

  it('requireAdmin rejects unauthenticated requests with UnauthorizedError', () => {
    const req = {} as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect((next as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('requireAdmin rejects non-admin users with ForbiddenError', () => {
    const req = { user: validPayload } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect((next as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('requireAdmin allows ADMIN users through', () => {
    const req = {
      user: { ...validPayload, role: 'ADMIN' },
    } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
