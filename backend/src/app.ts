import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import express, { Express } from 'express';
import { env } from './config/env';
import { prisma as defaultPrisma } from './config/prisma';
import { AuthController } from './controllers/auth.controller';
import { BookingController } from './controllers/booking.controller';
import { EventController } from './controllers/event.controller';
import { IClock } from './domain/interfaces';
import {
  BcryptPasswordHasher,
  JwtTokenService,
  SystemClock,
} from './infrastructure/security';
import { createAuthenticateMiddleware } from './middlewares/auth.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { PrismaBookingRepository } from './repositories/prisma-booking.repository';
import { PrismaEventRepository } from './repositories/prisma-event.repository';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';

export interface AppDependencies {
  prisma?: PrismaClient;
  clock?: IClock;
  jwtSecret?: string;
  jwtExpiresIn?: string;
  adminInviteCode?: string;
  corsOrigin?: string;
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
  const corsOrigin = deps.corsOrigin ?? env.corsOrigin;

  const userRepository = new PrismaUserRepository(prisma);
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret, jwtExpiresIn);

  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService,
    adminInviteCode,
  );
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(eventRepository, bookingRepository, clock);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);
  const authenticate = createAuthenticateMiddleware(tokenService);

  app.use(
    cors(
      corsOrigin
        ? {
            origin: corsOrigin.split(',').map((origin) => origin.trim()),
          }
        : undefined,
    ),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authController, authenticate));
  app.use('/api/events', createEventRouter(eventController, bookingController, authenticate));
  app.use('/api/bookings', createBookingRouter(bookingController, authenticate));

  app.use(errorHandler);

  return app;
}
