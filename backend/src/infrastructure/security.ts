import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../domain/errors';
import { IClock, IPasswordHasher, ITokenService } from '../domain/interfaces';
import { AuthTokenPayload, UserRole } from '../domain/types';

export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly saltRounds = 10) {}

  async hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.saltRounds);
  }

  async compare(plainText: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plainText, hash);
  }
}

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string = '24h',
  ) {}

  sign(payload: AuthTokenPayload): string {
    return jwt.sign(payload, this.secret, {
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (typeof decoded !== 'object' || decoded === null) {
        throw new UnauthorizedError('Invalid or expired token');
      }

      const { sub, email, name, role } = decoded as Record<string, unknown>;
      if (
        typeof sub !== 'string' ||
        typeof email !== 'string' ||
        typeof name !== 'string' ||
        (role !== 'USER' && role !== 'ADMIN')
      ) {
        throw new UnauthorizedError('Invalid or expired token');
      }

      return {
        sub,
        email,
        name,
        role: role as UserRole,
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}

export class SystemClock implements IClock {
  now(): Date {
    return new Date();
  }
}
