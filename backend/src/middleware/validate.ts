import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { HttpError } from './auth.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(
        new HttpError(422, 'VALIDATION_ERROR', 'Validation failed', result.error.flatten().fieldErrors),
      );
    }
    req.body = result.data;
    next();
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUuidParam(paramName = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const value = req.params[paramName];
    if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
      return next(new HttpError(422, 'VALIDATION_ERROR', `Invalid ${paramName} UUID`));
    }
    next();
  };
}
