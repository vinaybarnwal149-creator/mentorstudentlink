'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type MediaErrorKind = 'permission_denied' | 'no_device' | 'unknown' | null;

export function useMediaDevices(enabled: boolean) {
  const streamRef = useRef<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [mediaError, setMediaError] = useState<MediaErrorKind>(null);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  const requestMedia = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMediaError('no_device');
      return;
    }
    try {
      setMediaError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setLocalStream(stream);
      setAudioEnabled(true);
      setVideoEnabled(true);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMediaError('permission_denied');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setMediaError('no_device');
      } else {
        setMediaError('unknown');
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopTracks();
      return;
    }
    void requestMedia();
    return () => {
      stopTracks();
    };
  }, [enabled, requestMedia, stopTracks]);

  const toggleAudio = useCallback(() => {
    if (!streamRef.current) return;
    const next = !audioEnabled;
    streamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setAudioEnabled(next);
  }, [audioEnabled]);

  const toggleVideo = useCallback(() => {
    if (!streamRef.current) return;
    const next = !videoEnabled;
    streamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setVideoEnabled(next);
  }, [videoEnabled]);

  return {
    localStream,
    audioEnabled,
    videoEnabled,
    mediaError,
    toggleAudio,
    toggleVideo,
    retryMedia: requestMedia,
    stopTracks,
  };
}
