'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { LanguageId } from '@/types';

export function useCodeSync(
  socket: Socket | null,
  sessionId: string,
  initialCode: string,
  initialLanguage: LanguageId,
  initialVersion: number,
) {
  const [code, setCode] = useState(initialCode);
  const [language, setLanguage] = useState<LanguageId>(initialLanguage);
  const versionRef = useRef(initialVersion);
  const isApplyingRemoteRef = useRef(false);
  const throttleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCodeRef = useRef<string | null>(null);

  useEffect(() => {
    isApplyingRemoteRef.current = true;
    setCode(initialCode);
    setLanguage(initialLanguage);
    versionRef.current = initialVersion;
    const t = setTimeout(() => {
      isApplyingRemoteRef.current = false;
    }, 0);
    return () => clearTimeout(t);
  }, [initialCode, initialLanguage, initialVersion]);

  useEffect(() => {
    if (!socket) return;

    const onCodeUpdate = (payload: { content: string; version: number; authorId: string }) => {
      if (payload.version <= versionRef.current) return;
      versionRef.current = payload.version;
      isApplyingRemoteRef.current = true;
      setCode(payload.content);
      setTimeout(() => {
        isApplyingRemoteRef.current = false;
      }, 0);
    };

    const onLanguageUpdate = (payload: { language: LanguageId }) => {
      setLanguage(payload.language);
    };

    socket.on('code:update', onCodeUpdate);
    socket.on('code:language', onLanguageUpdate);

    return () => {
      socket.off('code:update', onCodeUpdate);
      socket.off('code:language', onLanguageUpdate);
    };
  }, [socket]);

  const flushChange = useCallback(
    (nextCode: string) => {
      if (!socket) return;
      socket.emit('code:change', {
        sessionId,
        content: nextCode,
        version: versionRef.current,
      });
    },
    [socket, sessionId],
  );

  const handleLocalCodeChange = useCallback(
    (nextValue: string) => {
      if (isApplyingRemoteRef.current) return;
      setCode(nextValue);
      pendingCodeRef.current = nextValue;
      if (throttleTimerRef.current) return;
      throttleTimerRef.current = setTimeout(() => {
        throttleTimerRef.current = null;
        if (pendingCodeRef.current !== null) {
          flushChange(pendingCodeRef.current);
          pendingCodeRef.current = null;
        }
      }, 120);
    },
    [flushChange],
  );

  const handleLanguageChange = useCallback(
    (nextLang: LanguageId) => {
      setLanguage(nextLang);
      socket?.emit('code:language', { sessionId, language: nextLang });
    },
    [socket, sessionId],
  );

  useEffect(() => {
    return () => {
      if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
    };
  }, []);

  return {
    code,
    language,
    isApplyingRemoteRef,
    handleLocalCodeChange,
    handleLanguageChange,
  };
}
