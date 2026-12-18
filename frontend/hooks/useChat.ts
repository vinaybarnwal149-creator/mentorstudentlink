'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { api } from '@/lib/api';
import type { ChatMessage } from '@/types';

export function useChat(socket: Socket | null, sessionId: string, enabled: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled || !sessionId) return;
    let active = true;
    setLoading(true);
    api
      .getMessages(sessionId, 200)
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId, enabled]);

  useEffect(() => {
    if (!socket) return;
    const onMessage = (msg: ChatMessage) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    };
    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:message', onMessage);
    };
  }, [socket]);

  const sendMessage = useCallback(
    (content: string): Promise<{ ok: boolean; error?: string }> => {
      return new Promise((resolve) => {
        if (!socket) {
          resolve({ ok: false, error: 'Not connected' });
          return;
        }
        socket.emit('chat:send', { sessionId, content }, (ack: { ok: boolean; error?: string }) => {
          resolve(ack ?? { ok: false, error: 'No response' });
        });
      });
    },
    [socket, sessionId],
  );

  return { messages, loading, sendMessage };
}
