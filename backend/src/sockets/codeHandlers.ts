import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { Profile } from '../types/index.js';
import { ALLOWED_LANGUAGES, type LanguageId } from '../types/index.js';
import { applyCodeChange, roomStates } from './roomState.js';

const MAX_CODE_BYTES = 200 * 1024; // 200 KB

const codeChangeSchema = z.object({
  sessionId: z.string().uuid(),
  content: z.string().max(MAX_CODE_BYTES),
  version: z.number().int().min(0),
});

const codeLanguageSchema = z.object({
  sessionId: z.string().uuid(),
  language: z.enum(ALLOWED_LANGUAGES as [LanguageId, ...LanguageId[]]),
});

export function registerCodeHandlers(_io: Server, socket: Socket): void {
  const user = socket.data.user as Profile;
  const joinedSessions = socket.data.joinedSessions as Set<string>;

  socket.on('code:change', (rawPayload: unknown) => {
    const parsed = codeChangeSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('error:event', { code: 'VALIDATION_ERROR', message: 'Invalid code payload' });
      return;
    }
    const { sessionId, content, version } = parsed.data;
    if (!joinedSessions.has(sessionId)) {
      socket.emit('error:event', { code: 'FORBIDDEN', message: 'Not joined to this session' });
      return;
    }
    const room = roomStates.get(sessionId);
    if (!room) return;

    const result = applyCodeChange(room, content, version);
    socket.to(`session:${sessionId}`).emit('code:update', {
      content: room.code,
      version: result.version,
      authorId: user.id,
    });
  });

  socket.on('code:language', (rawPayload: unknown) => {
    const parsed = codeLanguageSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('error:event', { code: 'VALIDATION_ERROR', message: 'Invalid language' });
      return;
    }
    const { sessionId, language } = parsed.data;
    if (!joinedSessions.has(sessionId)) {
      socket.emit('error:event', { code: 'FORBIDDEN', message: 'Not joined to this session' });
      return;
    }
    const room = roomStates.get(sessionId);
    if (!room) return;

    room.language = language;
    room.lastActivityAt = Date.now();
    room.snapshotDirty = true;
    socket.to(`session:${sessionId}`).emit('code:language', {
      language,
      authorId: user.id,
    });
  });
}
