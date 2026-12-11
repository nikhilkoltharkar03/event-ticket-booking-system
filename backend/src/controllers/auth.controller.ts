import { Request, Response } from 'express';
import { z } from 'zod';
import { UnauthorizedError } from '../domain/errors';
import { AuthService } from '../services/auth.service';

const registerBodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  adminInviteCode: z.string().optional(),
});

const loginBodySchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const payload = registerBodySchema.parse(req.body);
    const result = await this.authService.register(payload);
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const payload = loginBodySchema.parse(req.body);
    const result = await this.authService.login(payload);
    res.status(200).json(result);
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    res.status(200).json({
      user: {
        id: req.user.sub,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    });
  };
}
