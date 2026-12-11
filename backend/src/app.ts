import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from './config/env';
import { prisma as defaultPrisma } from './config/prisma';
import { AuthController } from './controllers/auth.controller';
import { AppError } from './domain/errors';
import { IClock } from './domain/interfaces';
import {
  BcryptPasswordHasher,
  JwtTokenService,
  SystemClock,
} from './infrastructure/security';
import { createAuthenticateMiddleware } from './middlewares/auth.middleware';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { AuthService } from './services/auth.service';

export interface AppDependencies {
  prisma?: PrismaClient;
  clock?: IClock;
  jwtSecret?: string;
  jwtExpiresIn?: string;
  adminInviteCode?: string;
}

/**
 * Composition root: wires repositories, services, controllers, and Express middlewares.
 */
export function createApp(deps: AppDependencies = {}): Express {
  const app = express();
  const prisma = deps.prisma ?? defaultPrisma;
  const clock = deps.clock ?? new SystemClock();
  const jwtSecret = deps.jwtSecret ?? env.jwtSecret;
  const jwtExpiresIn = deps.jwtExpiresIn ?? env.jwtExpiresIn;
  const adminInviteCode = deps.adminInviteCode ?? env.adminInviteCode;

  void clock;

  const userRepository = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret, jwtExpiresIn);
  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService,
    adminInviteCode,
  );

  const authController = new AuthController(authService);
  const authenticate = createAuthenticateMiddleware(tokenService);

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authController, authenticate));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
        ...(err.details !== undefined ? { details: err.details } : {}),
      });
      return;
    }

    if (err instanceof ZodError) {
      res.status(400).json({
        error: err.issues[0]?.message ?? 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: err.issues,
      });
      return;
    }

    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}
