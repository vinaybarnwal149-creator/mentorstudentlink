import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { DataStore } from '../lib/store.js';
import type { Profile } from '../types/index.js';
import { getOrCreateRoomState, roomStates } from './roomState.js';

const joinPayloadSchema = z.object({
  sessionId: z.string().uuid(),
});

export function getPresenceList(sessionId: string) {
  const room = roomStates.get(sessionId);
  if (!room) return [];
  return Array.from(room.participants.values()).map((p) => ({
    userId: p.userId,
    fullName: p.fullName,
    role: p.role,
    online: true,
  }));
}

export function registerRoomHandlers(io: Server, socket: Socket, store: DataStore): void {
  const user = socket.data.user as Profile;
  const joinedSessions = socket.data.joinedSessions as Set<string>;

  socket.on('room:join', async (rawPayload: unknown, ack?: (res: unknown) => void) => {
    const parsed = joinPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      ack?.({ ok: false, error: 'Invalid sessionId' });
      return;
    }
    const { sessionId } = parsed.data;
    const session = await store.getSessionById(sessionId);
    if (!session) {
      ack?.({ ok: false, error: 'Session not found' });
      return;
    }
    if (session.mentorId !== user.id && session.studentId !== user.id) {
      ack?.({ ok: false, error: 'Forbidden' });
      return;
    }
    if (session.status === 'ended') {
      ack?.({ ok: false, error: 'Session has ended' });
      return;
    }

    // Hydrate room state if not in memory
    let room = roomStates.get(sessionId);
    if (!room) {
      const snapshot = await store.getLatestSnapshot(sessionId);
      room = getOrCreateRoomState(sessionId, {
        code: snapshot?.content ?? '',
        language: snapshot?.language ?? session.language,
        version: snapshot?.version ?? 0,
      });
    }

    // Duplicate tab handling: replace older socket for the same user
    const existing = room.participants.get(user.id);
    if (existing && existing.socketId !== socket.id) {
      io.to(existing.socketId).emit('session:replaced', {});
      const oldSocket = io.sockets.sockets.get(existing.socketId);
      if (oldSocket) {
        (oldSocket.data.joinedSessions as Set<string> | undefined)?.delete(sessionId);
        await oldSocket.leave(`session:${sessionId}`);
      }
    }

    room.participants.set(user.id, {
      userId: user.id,
      socketId: socket.id,
      role: user.role,
      fullName: user.fullName,
    });
    room.lastActivityAt = Date.now();
    joinedSessions.add(sessionId);
    await socket.join(`session:${sessionId}`);
    await store.touchSessionActivity(sessionId);

    const participants = getPresenceList(sessionId);
    io.to(`session:${sessionId}`).emit('presence:update', { participants });

    const sysMsg = await store.createMessage({
      sessionId,
      senderId: null,
      type: 'system',
      content: `${user.fullName} joined`,
    });
    io.to(`session:${sessionId}`).emit('chat:message', sysMsg);

    ack?.({
      ok: true,
      state: {
        code: room.code,
        language: room.language,
        version: room.version,
        participants,
        status: session.status,
      },
    });
  });

  const handleLeave = async (sessionId: string) => {
    if (!joinedSessions.has(sessionId)) return;
    joinedSessions.delete(sessionId);
    await socket.leave(`session:${sessionId}`);

    const room = roomStates.get(sessionId);
    if (room) {
      const current = room.participants.get(user.id);
      if (current?.socketId === socket.id) {
        room.participants.delete(user.id);
        room.lastActivityAt = Date.now();
        if (room.participants.size === 0 && room.snapshotDirty) {
          await store.saveSnapshot({
            sessionId,
            language: room.language,
            content: room.code,
            version: room.version,
            createdBy: user.id,
          });
          room.snapshotDirty = false;
        }
        io.to(`session:${sessionId}`).emit('presence:update', {
          participants: getPresenceList(sessionId),
        });
        const sysMsg = await store.createMessage({
          sessionId,
          senderId: null,
          type: 'system',
          content: `${user.fullName} left`,
        });
        io.to(`session:${sessionId}`).emit('chat:message', sysMsg);
      }
    }
  };

  socket.on('room:leave', async (rawPayload: unknown) => {
    const parsed = joinPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) return;
    await handleLeave(parsed.data.sessionId);
  });

  socket.on('disconnect', async () => {
    for (const sessionId of Array.from(joinedSessions)) {
      await handleLeave(sessionId);
    }
  });
}
