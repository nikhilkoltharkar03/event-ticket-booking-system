import { Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors';
import { AuthService, LoginInput, RegisterInput } from '../services/auth.service';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body as RegisterInput);
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body as LoginInput);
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
