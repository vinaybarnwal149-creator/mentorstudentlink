import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from './constants';

export function createSocketConnection(token: string): Socket {
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}
