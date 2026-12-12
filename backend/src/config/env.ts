import 'dotenv/config';

/**
 * Validated runtime configuration loaded from environment variables.
 */
export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  adminInviteCode: process.env.ADMIN_INVITE_CODE ?? '',
  corsOrigin: process.env.CORS_ORIGIN ?? '',
} as const;
