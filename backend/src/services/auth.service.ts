import { ConflictError, ForbiddenError, UnauthorizedError } from '../domain/errors';
import { IPasswordHasher, ITokenService, IUserRepository } from '../domain/interfaces';
import { AuthResult, toPublicUser, UserRecord, UserRole } from '../domain/types';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  adminInviteCode?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/**
 * Handles user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
    private readonly adminInviteCode: string = '',
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.name.trim();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictError('An account with this email already exists');
    }

    const role = this.resolveRole(input.adminInviteCode);
    const passwordHash = await this.passwordHasher.hash(input.password);

    const createdUser = await this.userRepository.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role,
    });

    return this.buildAuthResult(createdUser);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  private resolveRole(providedInviteCode?: string): UserRole {
    if (!providedInviteCode) {
      return 'USER';
    }

    if (!this.adminInviteCode || providedInviteCode !== this.adminInviteCode) {
      throw new ForbiddenError('Invalid admin invite code');
    }

    return 'ADMIN';
  }

  private buildAuthResult(user: UserRecord): AuthResult {
    const publicUser = toPublicUser(user);
    const token = this.tokenService.sign({
      sub: publicUser.id,
      email: publicUser.email,
      name: publicUser.name,
      role: publicUser.role,
    });

    return {
      token,
      user: publicUser,
    };
  }
}
