import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { getAllowedOrigins } from '../config/env.js';
import type { DataStore } from '../lib/store.js';
import { registerChatHandlers } from './chatHandlers.js';
import { registerCodeHandlers } from './codeHandlers.js';
import { registerRoomHandlers } from './roomHandlers.js';
import { registerRtcHandlers } from './rtcHandlers.js';

export function createSocketServer(httpServer: HttpServer, store: DataStore): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use(async (socket, next) => {
    try {
      const token =
        typeof socket.handshake.auth?.token === 'string'
          ? socket.handshake.auth.token
          : undefined;
      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }
      const user = await store.verifyToken(token);
      if (!user) {
        return next(new Error('UNAUTHORIZED'));
      }
      socket.data.user = user;
      socket.data.joinedSessions = new Set<string>();
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    registerRoomHandlers(io, socket, store);
    registerCodeHandlers(io, socket);
    registerChatHandlers(io, socket, store);
    registerRtcHandlers(io, socket);
  });

  return io;
}
