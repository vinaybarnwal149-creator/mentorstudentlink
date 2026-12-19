import { Router } from 'express';
import type { Server as SocketIOServer } from 'socket.io';
import { z } from 'zod';
import { getAllowedOrigins } from '../config/env.js';
import type { DataStore } from '../lib/store.js';
import { HttpError, requireAuth, requireRole } from '../middleware/auth.js';
import { createSessionRateLimiter } from '../middleware/rateLimit.js';
import { validateBody, validateUuidParam } from '../middleware/validate.js';
import { roomStates } from '../sockets/roomState.js';
import { ALLOWED_LANGUAGES, type LanguageId, type Session, type SessionStatus } from '../types/index.js';

const createSessionSchema = z.object({
  title: z.string().trim().min(3).max(80),
  language: z.enum(ALLOWED_LANGUAGES as [LanguageId, ...LanguageId[]]).default('javascript'),
});

const joinSessionSchema = z.object({
  token: z.string().trim().min(10).max(128),
});

function sanitizeSessionForUser(session: Session, userId: string): Session {
  if (session.mentorId === userId) {
    return session;
  }
  const { inviteToken: _omit, ...rest } = session;
  return rest;
}

function isParticipant(session: Session, userId: string): boolean {
  return session.mentorId === userId || session.studentId === userId;
}

export function createSessionsRouter(store: DataStore, getIo: () => SocketIOServer | null): Router {
  const router = Router();
  const auth = requireAuth(store);

  // 4. Create session (mentor)
  router.post(
    '/',
    auth,
    requireRole('mentor'),
    createSessionRateLimiter,
    validateBody(createSessionSchema),
    async (req, res, next) => {
      try {
        const session = await store.createSession({
          mentorId: req.user!.id,
          title: req.body.title,
          language: req.body.language,
        });
        const allowed = getAllowedOrigins();
        const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/+$/, '') : '';
        const baseUrl = (reqOrigin && allowed.includes(reqOrigin) ? reqOrigin : allowed[0]) ?? 'http://localhost:3000';
        const inviteUrl = `${baseUrl}/join/${session.inviteToken}`;
        res.status(201).json({ session, inviteUrl });
      } catch (err) {
        next(err);
      }
    },
  );

  // 5. List sessions for current user
  router.get('/', auth, async (req, res, next) => {
    try {
      const statusParam = req.query.status;
      let status: SessionStatus | undefined;
      if (typeof statusParam === 'string' && statusParam.length > 0) {
        if (!['scheduled', 'active', 'ended'].includes(statusParam)) {
          return next(new HttpError(422, 'VALIDATION_ERROR', 'Invalid status filter'));
        }
        status = statusParam as SessionStatus;
      }
      const sessions = await store.listSessionsForUser(req.user!.id, status);
      res.json({
        sessions: sessions.map((s) => sanitizeSessionForUser(s, req.user!.id)),
      });
    } catch (err) {
      next(err);
    }
  });

  // 7. Preview invite
  router.get('/invite/:token', auth, async (req, res, next) => {
    try {
      const token = String(req.params.token ?? '').trim();
      const session = await store.getSessionByInviteToken(token);
      if (!session) {
        return next(new HttpError(404, 'NOT_FOUND', 'Invite link is invalid or expired'));
      }
      let state: 'joinable' | 'already_joined' | 'full' | 'ended' = 'joinable';
      if (session.status === 'ended') {
        state = 'ended';
      } else if (session.studentId === req.user!.id) {
        state = 'already_joined';
      } else if (session.studentId && session.studentId !== req.user!.id) {
        state = 'full';
      }

      res.json({
        id: session.id,
        title: session.title,
        language: session.language,
        mentorName: session.mentorName ?? 'Mentor',
        status: session.status,
        state,
      });
    } catch (err) {
      next(err);
    }
  });

  // 8. Join session via invite token (student only)
  router.post(
    '/join',
    auth,
    requireRole('student'),
    validateBody(joinSessionSchema),
    async (req, res, next) => {
      try {
        const session = await store.getSessionByInviteToken(req.body.token);
        if (!session) {
          return next(new HttpError(404, 'NOT_FOUND', 'Invite link is invalid or expired'));
        }
        if (session.status === 'ended') {
          return next(new HttpError(410, 'SESSION_ENDED', 'This session has already ended'));
        }
        if (session.studentId && session.studentId !== req.user!.id) {
          return next(new HttpError(409, 'CONFLICT', 'Session is full'));
        }
        if (session.studentId === req.user!.id) {
          res.json({ session: sanitizeSessionForUser(session, req.user!.id) });
          return;
        }
        const updated = await store.bindStudentToSession(session.id, req.user!.id);
        res.json({ session: sanitizeSessionForUser(updated, req.user!.id) });
      } catch (err) {
        next(err);
      }
    },
  );

  // 6. Get session details
  router.get('/:id', auth, validateUuidParam('id'), async (req, res, next) => {
    try {
      const session = await store.getSessionById(String(req.params.id));
      if (!session) {
        return next(new HttpError(404, 'NOT_FOUND', 'Session not found'));
      }
      if (!isParticipant(session, req.user!.id)) {
        return next(new HttpError(403, 'FORBIDDEN', 'You do not have access to this session'));
      }
      res.json({ session: sanitizeSessionForUser(session, req.user!.id) });
    } catch (err) {
      next(err);
    }
  });

  // 9. Start session (mentor)
  router.post('/:id/start', auth, requireRole('mentor'), validateUuidParam('id'), async (req, res, next) => {
    try {
      const session = await store.getSessionById(String(req.params.id));
      if (!session) {
        return next(new HttpError(404, 'NOT_FOUND', 'Session not found'));
      }
      if (session.mentorId !== req.user!.id) {
        return next(new HttpError(403, 'FORBIDDEN', 'Only the session mentor can start this session'));
      }
      if (session.status === 'ended') {
        return next(new HttpError(409, 'CONFLICT', 'Cannot start an ended session'));
      }
      const updated = session.status === 'active' ? session : await store.startSession(session.id);
      const io = getIo();
      if (io && session.status !== 'active') {
        io.to(`session:${session.id}`).emit('session:started', {
          startedAt: updated.startedAt,
        });
        const sysMsg = await store.createMessage({
          sessionId: session.id,
          senderId: null,
          type: 'system',
          content: 'Session started',
        });
        io.to(`session:${session.id}`).emit('chat:message', sysMsg);
      }
      res.json({ session: updated });
    } catch (err) {
      next(err);
    }
  });

  // 10. End session (mentor)
  router.post('/:id/end', auth, requireRole('mentor'), validateUuidParam('id'), async (req, res, next) => {
    try {
      const session = await store.getSessionById(String(req.params.id));
      if (!session) {
        return next(new HttpError(404, 'NOT_FOUND', 'Session not found'));
      }
      if (session.mentorId !== req.user!.id) {
        return next(new HttpError(403, 'FORBIDDEN', 'Only the session mentor can end this session'));
      }
      if (session.status === 'ended') {
        res.json({ session });
        return;
      }

      const room = roomStates.get(session.id);
      if (room && room.snapshotDirty) {
        await store.saveSnapshot({
          sessionId: session.id,
          language: room.language,
          content: room.code,
          version: room.version,
          createdBy: req.user!.id,
        });
        room.snapshotDirty = false;
      }

      const updated = await store.endSession(session.id);
      const io = getIo();
      if (io) {
        const sysMsg = await store.createMessage({
          sessionId: session.id,
          senderId: null,
          type: 'system',
          content: 'Session ended',
        });
        io.to(`session:${session.id}`).emit('chat:message', sysMsg);
        io.to(`session:${session.id}`).emit('session:ended', {
          endedAt: updated.endedAt,
          reason: 'ended_by_mentor',
        });
      }
      roomStates.delete(session.id);
      res.json({ session: updated });
    } catch (err) {
      next(err);
    }
  });

  // 11. Chat history
  router.get('/:id/messages', auth, validateUuidParam('id'), async (req, res, next) => {
    try {
      const session = await store.getSessionById(String(req.params.id));
      if (!session) {
        return next(new HttpError(404, 'NOT_FOUND', 'Session not found'));
      }
      if (!isParticipant(session, req.user!.id)) {
        return next(new HttpError(403, 'FORBIDDEN', 'You do not have access to this session'));
      }
      const rawLimit = Number(req.query.limit ?? 200);
      const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 500) : 200;
      const messages = await store.listMessages(session.id, limit);
      res.json({ messages });
    } catch (err) {
      next(err);
    }
  });

  // 12. Latest code snapshot (live room state wins if hot)
  router.get('/:id/code', auth, validateUuidParam('id'), async (req, res, next) => {
    try {
      const session = await store.getSessionById(String(req.params.id));
      if (!session) {
        return next(new HttpError(404, 'NOT_FOUND', 'Session not found'));
      }
      if (!isParticipant(session, req.user!.id)) {
        return next(new HttpError(403, 'FORBIDDEN', 'You do not have access to this session'));
      }
      const liveRoom = roomStates.get(session.id);
      if (liveRoom) {
        res.json({
          language: liveRoom.language,
          content: liveRoom.code,
          version: liveRoom.version,
        });
        return;
      }
      const snapshot = await store.getLatestSnapshot(session.id);
      res.json(
        snapshot ?? {
          language: session.language,
          content: '',
          version: 0,
        },
      );
    } catch (err) {
      next(err);
    }
  });

  return router;
}
