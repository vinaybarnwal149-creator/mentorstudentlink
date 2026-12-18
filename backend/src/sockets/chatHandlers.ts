import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { DataStore } from '../lib/store.js';
import type { Profile } from '../types/index.js';
import { roomStates } from './roomState.js';

const chatSendSchema = z.object({
  sessionId: z.string().uuid(),
  content: z.string().trim().min(1).max(2000),
});

export function registerChatHandlers(io: Server, socket: Socket, store: DataStore): void {
  const user = socket.data.user as Profile;
  const joinedSessions = socket.data.joinedSessions as Set<string>;
  const recentTimestamps: number[] = [];

  socket.on('chat:send', async (rawPayload: unknown, ack?: (res: unknown) => void) => {
    const parsed = chatSendSchema.safeParse(rawPayload);
    if (!parsed.success) {
      ack?.({ ok: false, error: 'Message must be 1–2000 characters' });
      return;
    }
    const { sessionId, content } = parsed.data;
    if (!joinedSessions.has(sessionId)) {
      ack?.({ ok: false, error: 'Not joined to this session' });
      return;
    }

    // Simple per-socket rate limit: max 5 messages per second
    const now = Date.now();
    while (recentTimestamps.length > 0 && now - recentTimestamps[0]! > 1000) {
      recentTimestamps.shift();
    }
    if (recentTimestamps.length >= 5) {
      ack?.({ ok: false, error: 'Rate limit exceeded' });
      return;
    }
    recentTimestamps.push(now);

    const room = roomStates.get(sessionId);
    if (room) {
      room.lastActivityAt = now;
    }
    await store.touchSessionActivity(sessionId);

    const saved = await store.createMessage({
      sessionId,
      senderId: user.id,
      type: 'user',
      content,
    });
    io.to(`session:${sessionId}`).emit('chat:message', saved);
    ack?.({ ok: true });
  });
}
