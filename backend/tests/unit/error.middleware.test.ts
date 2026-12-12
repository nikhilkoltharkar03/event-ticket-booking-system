import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ValidationError } from '../../src/domain/errors';
import { errorHandler } from '../../src/middlewares/error.middleware';

function createMockResponse() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const res = { status } as unknown as Response;
  return { res, status, json };
}

describe('errorHandler middleware (unit)', () => {
  const req = {} as Request;
  const next = vi.fn() as unknown as NextFunction;

  it('formats AppError instances with statusCode, code, and optional details', () => {
    const { res, status, json } = createMockResponse();
    const err = new ValidationError('Invalid input', [{ field: 'tickets', message: 'Min 1' }]);

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: 'Invalid input',
      code: 'VALIDATION_ERROR',
      details: [{ field: 'tickets', message: 'Min 1' }],
    });
  });

  it('formats ZodError into 400 VALIDATION_ERROR', () => {
    const { res, status, json } = createMockResponse();
    const parsed = z.object({ name: z.string().min(1, 'Name required') }).safeParse({ name: '' });
    if (parsed.success) {
      throw new Error('Expected Zod validation failure');
    }

    errorHandler(parsed.error, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Name required',
        code: 'VALIDATION_ERROR',
      }),
    );
  });

  it('maps Prisma P2002 unique constraint error to 409 CONFLICT', () => {
    const { res, status, json } = createMockResponse();
    const prismaError = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.19.3',
    });

    errorHandler(prismaError, req, res, next);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: 'A record with this unique value already exists',
      code: 'CONFLICT',
    });
  });

  it('maps malformed JSON SyntaxError with body property to 400 INVALID_JSON', () => {
    const { res, status, json } = createMockResponse();
    const syntaxErr = Object.assign(new SyntaxError('Unexpected token'), { body: '{bad' });

    errorHandler(syntaxErr, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: 'Malformed JSON request body',
      code: 'INVALID_JSON',
    });
  });

  it('returns 500 INTERNAL_ERROR for unknown errors without leaking internal details', () => {
    const { res, status, json } = createMockResponse();

    errorHandler(new Error('Sensitive DB connection string leak'), req, res, next);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  });
});
