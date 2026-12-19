import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL } from './constants';

export function createSocketConnection(token: string): Socket {
  if (!SOCKET_URL) {
    throw new Error('NEXT_PUBLIC_SOCKET_URL is not configured in the deployment environment.');
  }
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
}
