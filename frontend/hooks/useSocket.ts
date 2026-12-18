'use client';

import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { getAccessToken } from '@/lib/api';
import { createSocketConnection } from '@/lib/socket';
import type { LanguageId, ParticipantPresence, SessionStatus } from '@/types';

export interface RoomInitialState {
  code: string;
  language: LanguageId;
  version: number;
  participants: ParticipantPresence[];
  status: SessionStatus;
}

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export function useSocket(sessionId: string, enabled: boolean) {
  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [participants, setParticipants] = useState<ParticipantPresence[]>([]);
  const [replacedByAnotherTab, setReplacedByAnotherTab] = useState(false);
  const [initialState, setInitialState] = useState<RoomInitialState | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const joinRoom = (sock: Socket) => {
    sock.emit(
      'room:join',
      { sessionId },
      (ack: { ok: boolean; state?: RoomInitialState; error?: string }) => {
        if (!ack?.ok || !ack.state) {
          setJoinError(ack?.error || 'Failed to join room');
          return;
        }
        setJoinError(null);
        setInitialState(ack.state);
        setParticipants(ack.state.participants);
      },
    );
  };

  useEffect(() => {
    if (!enabled || !sessionId) return;
    let cancelled = false;

    async function init() {
      const token = await getAccessToken();
      if (!token || cancelled) return;

      const sock = createSocketConnection(token);
      socketRef.current = sock;
      setSocket(sock);

      sock.on('connect', () => {
        setConnectionState('connected');
        joinRoom(sock);
      });

      sock.io.on('reconnect_attempt', () => {
        setConnectionState('reconnecting');
      });

      sock.on('disconnect', () => {
        setConnectionState('reconnecting');
      });

      sock.on('presence:update', (payload: { participants: ParticipantPresence[] }) => {
        setParticipants(payload.participants);
      });

      sock.on('session:replaced', () => {
        setReplacedByAnotherTab(true);
        setConnectionState('disconnected');
        sock.disconnect();
      });
    }

    void init();

    return () => {
      cancelled = true;
      const s = socketRef.current;
      if (s) {
        s.emit('room:leave', { sessionId });
        s.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, enabled]);

  const reconnectHere = async () => {
    setReplacedByAnotherTab(false);
    const token = await getAccessToken();
    if (!token) return;
    const sock = createSocketConnection(token);
    socketRef.current = sock;
    setSocket(sock);
    sock.on('connect', () => {
      setConnectionState('connected');
      joinRoom(sock);
    });
  };

  return {
    socket,
    connectionState,
    participants,
    replacedByAnotherTab,
    initialState,
    joinError,
    reconnectHere,
  };
}
