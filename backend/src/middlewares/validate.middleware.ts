import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { ValidationError } from '../domain/errors';

declare global {
  namespace Express {
    interface Request {
      validatedQuery?: unknown;
    }
  }
}

function formatZodIssues(issues: { path: (string | number)[]; message: string }[]) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

/**
 * Validates req.body against a Zod schema and replaces req.body with parsed data.
 */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstMessage = result.error.issues[0]?.message ?? 'Invalid request body';
      next(new ValidationError(firstMessage, formatZodIssues(result.error.issues)));
      return;
    }

    req.body = result.data;
    next();
  };
}

/**
 * Validates req.query against a Zod schema and attaches parsed query values to req.validatedQuery.
 */
export function validateQuery(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const firstMessage = result.error.issues[0]?.message ?? 'Invalid query parameters';
      next(new ValidationError(firstMessage, formatZodIssues(result.error.issues)));
      return;
    }

    req.validatedQuery = result.data;
    next();
  };
}
