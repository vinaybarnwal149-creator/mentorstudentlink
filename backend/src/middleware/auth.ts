import type { NextFunction, Request, Response } from 'express';
import type { DataStore } from '../lib/store.js';
import type { Profile } from '../types/index.js';

declare global {
  namespace Express {
    interface Request {
      user?: Profile;
    }
  }
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export function requireAuth(store: DataStore) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const header = req.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) {
        return next(new HttpError(401, 'UNAUTHORIZED', 'Missing or invalid Authorization header'));
      }
      const token = header.slice('Bearer '.length).trim();
      if (!token) {
        return next(new HttpError(401, 'UNAUTHORIZED', 'Empty bearer token'));
      }
      const user = await store.verifyToken(token);
      if (!user) {
        return next(new HttpError(401, 'UNAUTHORIZED', 'Invalid or expired token'));
      }
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireRole(role: 'mentor' | 'student') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new HttpError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (req.user.role !== role) {
      return next(new HttpError(403, 'FORBIDDEN', `Only ${role}s can perform this action`));
    }
    next();
  };
}
