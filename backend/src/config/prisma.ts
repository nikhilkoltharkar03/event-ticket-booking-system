import { PrismaClient } from '@prisma/client';

/**
 * Creates a PrismaClient instance, optionally overriding the database URL.
 */
export function createPrismaClient(databaseUrl?: string): PrismaClient {
  if (databaseUrl) {
    return new PrismaClient({
      datasources: {
        db: { url: databaseUrl },
      },
    });
  }
  return new PrismaClient();
}

export const prisma = createPrismaClient();
