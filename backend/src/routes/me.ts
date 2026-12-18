import { Router } from 'express';
import { z } from 'zod';
import type { DataStore } from '../lib/store.js';
import { HttpError, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const updateMeSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

export function createMeRouter(store: DataStore): Router {
  const router = Router();
  const auth = requireAuth(store);

  router.get('/me', auth, (req, res) => {
    res.json(req.user);
  });

  router.patch('/me', auth, validateBody(updateMeSchema), async (req, res, next) => {
    try {
      const updated = await store.updateProfile(req.user!.id, req.body);
      if (!updated) {
        return next(new HttpError(404, 'NOT_FOUND', 'Profile not found'));
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
