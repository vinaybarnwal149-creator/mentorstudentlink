import { Router } from 'express';
import { z } from 'zod';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { HttpError } from '../middleware/auth.js';
import { signupRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';

const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['mentor', 'student']),
});

export function createAuthRouter(): Router {
  const router = Router();

  router.post(
    '/signup',
    signupRateLimiter,
    validateBody(signupSchema),
    async (req, res, next) => {
      try {
        const supabase = getSupabaseAdmin();
        if (!supabase) {
          return next(
            new HttpError(500, 'INTERNAL', 'Supabase service-role client is not configured'),
          );
        }

        const { fullName, email, password, role } = req.body as z.infer<typeof signupSchema>;

        const { data, error } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            role,
          },
        });

        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
            return next(new HttpError(409, 'CONFLICT', 'An account with this email already exists'));
          }
          return next(new HttpError(400, 'VALIDATION_ERROR', error.message));
        }

        res.status(201).json({
          user: {
            id: data.user.id,
            email: data.user.email,
            fullName,
            role,
          },
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
