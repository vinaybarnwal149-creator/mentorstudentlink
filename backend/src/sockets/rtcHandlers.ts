import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { Profile } from '../types/index.js';

const sessionOnlySchema = z.object({
  sessionId: z.string().uuid(),
});

const sdpSchema = z.object({
  sessionId: z.string().uuid(),
  sdp: z.unknown(),
});

const iceCandidateSchema = z.object({
  sessionId: z.string().uuid(),
  candidate: z.unknown(),
});

const mediaStateSchema = z.object({
  sessionId: z.string().uuid(),
  audio: z.boolean(),
  video: z.boolean(),
});

export function registerRtcHandlers(_io: Server, socket: Socket): void {
  const user = socket.data.user as Profile;
  const joinedSessions = socket.data.joinedSessions as Set<string>;

  const guard = (sessionId: string): boolean => {
    if (!joinedSessions.has(sessionId)) {
      socket.emit('error:event', { code: 'FORBIDDEN', message: 'Not joined to this session' });
      return false;
    }
    return true;
  };

  socket.on('rtc:ready', (raw: unknown) => {
    const parsed = sessionOnlySchema.safeParse(raw);
    if (!parsed.success || !guard(parsed.data.sessionId)) return;
    socket.to(`session:${parsed.data.sessionId}`).emit('rtc:peer-ready', {
      fromUserId: user.id,
    });
  });

  socket.on('rtc:offer', (raw: unknown) => {
    const parsed = sdpSchema.safeParse(raw);
    if (!parsed.success || !guard(parsed.data.sessionId)) return;
    socket.to(`session:${parsed.data.sessionId}`).emit('rtc:offer', {
      sdp: parsed.data.sdp,
      fromUserId: user.id,
    });
  });

  socket.on('rtc:answer', (raw: unknown) => {
    const parsed = sdpSchema.safeParse(raw);
    if (!parsed.success || !guard(parsed.data.sessionId)) return;
    socket.to(`session:${parsed.data.sessionId}`).emit('rtc:answer', {
      sdp: parsed.data.sdp,
      fromUserId: user.id,
    });
  });

  socket.on('rtc:ice-candidate', (raw: unknown) => {
    const parsed = iceCandidateSchema.safeParse(raw);
    if (!parsed.success || !guard(parsed.data.sessionId)) return;
    socket.to(`session:${parsed.data.sessionId}`).emit('rtc:ice-candidate', {
      candidate: parsed.data.candidate,
      fromUserId: user.id,
    });
  });

  socket.on('rtc:media-state', (raw: unknown) => {
    const parsed = mediaStateSchema.safeParse(raw);
    if (!parsed.success || !guard(parsed.data.sessionId)) return;
    socket.to(`session:${parsed.data.sessionId}`).emit('rtc:media-state', {
      audio: parsed.data.audio,
      video: parsed.data.video,
      fromUserId: user.id,
    });
  });

  socket.on('rtc:restart', (raw: unknown) => {
    const parsed = sessionOnlySchema.safeParse(raw);
    if (!parsed.success || !guard(parsed.data.sessionId)) return;
    socket.to(`session:${parsed.data.sessionId}`).emit('rtc:restart', {
      fromUserId: user.id,
    });
  });
}
