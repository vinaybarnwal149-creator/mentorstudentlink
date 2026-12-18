import type { Server } from 'socket.io';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import type { DataStore } from '../lib/store.js';
import { roomStates } from '../sockets/roomState.js';

export function startBackgroundJobs(store: DataStore, getIo: () => Server | null): () => void {
  // 1. Autosave dirty code snapshots every 10 seconds
  const autosaveTimer = setInterval(async () => {
    for (const [sessionId, room] of roomStates.entries()) {
      if (!room.snapshotDirty) continue;
      try {
        await store.saveSnapshot({
          sessionId,
          language: room.language,
          content: room.code,
          version: room.version,
        });
        room.snapshotDirty = false;
      } catch (err) {
        logger.error({ err, sessionId }, 'Failed to autosave code snapshot');
      }
    }
  }, 10_000);

  // 2. Sweep idle or expired sessions every 60 seconds
  const sweepTimer = setInterval(async () => {
    try {
      const now = Date.now();
      const idleCutoffIso = new Date(now - env.SESSION_IDLE_TIMEOUT_MIN * 60_000).toISOString();
      const maxAgeCutoffIso = new Date(now - env.SESSION_MAX_HOURS * 3_600_000).toISOString();
      const stale = await store.findStaleActiveOrScheduledSessions(idleCutoffIso, maxAgeCutoffIso);

      for (const session of stale) {
        const room = roomStates.get(session.id);
        // Only time out if no participants are currently connected (or max age exceeded)
        const maxAgeExceeded = new Date(session.createdAt).getTime() < now - env.SESSION_MAX_HOURS * 3_600_000;
        if (room && room.participants.size > 0 && !maxAgeExceeded) {
          continue;
        }
        if (room && room.snapshotDirty) {
          await store.saveSnapshot({
            sessionId: session.id,
            language: room.language,
            content: room.code,
            version: room.version,
          });
          room.snapshotDirty = false;
        }
        const ended = await store.endSession(session.id);
        const io = getIo();
        if (io) {
          const sysMsg = await store.createMessage({
            sessionId: session.id,
            senderId: null,
            type: 'system',
            content: 'Session ended due to timeout',
          });
          io.to(`session:${session.id}`).emit('chat:message', sysMsg);
          io.to(`session:${session.id}`).emit('session:ended', {
            endedAt: ended.endedAt,
            reason: 'timeout',
          });
        }
        roomStates.delete(session.id);
      }
    } catch (err) {
      logger.error({ err }, 'Session cleanup sweeper error');
    }
  }, 60_000);

  return () => {
    clearInterval(autosaveTimer);
    clearInterval(sweepTimer);
  };
}
