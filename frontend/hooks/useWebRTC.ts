'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { api } from '@/lib/api';
import type { Role } from '@/types';

export type RtcState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed';

export function useWebRTC(opts: {
  socket: Socket | null;
  sessionId: string;
  role: Role | undefined;
  localStream: MediaStream | null;
  audioEnabled: boolean;
  videoEnabled: boolean;
  peerOnline: boolean;
}) {
  const { socket, sessionId, role, localStream, audioEnabled, videoEnabled, peerOnline } = opts;
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const iceQueueRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescSetRef = useRef(false);
  const iceRestartTriedRef = useRef(false);
  const iceServersRef = useRef<RTCIceServer[]>([{ urls: 'stun:stun.l.google.com:19302' }]);

  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [rtcState, setRtcState] = useState<RtcState>('idle');
  const [remoteMediaState, setRemoteMediaState] = useState({ audio: true, video: true });

  useEffect(() => {
    api
      .getIceServers()
      .then((res) => {
        if (res.iceServers?.length) {
          iceServersRef.current = res.iceServers;
        }
      })
      .catch(() => {});
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    remoteDescSetRef.current = false;
    iceQueueRef.current = [];
    setRemoteStream(null);
  }, []);

  const createPeerConnection = useCallback(() => {
    cleanupPeerConnection();
    const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });
    pcRef.current = pc;
    const remote = new MediaStream();
    setRemoteStream(remote);

    if (localStream) {
      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream);
      });
    }

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((t) => remote.addTrack(t));
      setRemoteStream(new MediaStream(remote.getTracks()));
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('rtc:ice-candidate', {
          sessionId,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      if (state === 'connected' || state === 'completed') {
        iceRestartTriedRef.current = false;
        setRtcState('connected');
      } else if (state === 'checking') {
        setRtcState('connecting');
      } else if (state === 'disconnected') {
        setRtcState('reconnecting');
      } else if (state === 'failed') {
        if (!iceRestartTriedRef.current && role === 'mentor') {
          iceRestartTriedRef.current = true;
          setRtcState('reconnecting');
          pc.restartIce();
        } else {
          setRtcState('failed');
        }
      }
    };

    return pc;
  }, [cleanupPeerConnection, localStream, role, sessionId, socket]);

  const flushIceQueue = useCallback(async (pc: RTCPeerConnection) => {
    while (iceQueueRef.current.length > 0) {
      const cand = iceQueueRef.current.shift();
      if (cand) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // ignore stale candidate
        }
      }
    }
  }, []);

  const initiateOffer = useCallback(async () => {
    if (!socket || role !== 'mentor') return;
    const pc = createPeerConnection();
    setRtcState('connecting');
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit('rtc:offer', { sessionId, sdp: pc.localDescription });
  }, [createPeerConnection, role, sessionId, socket]);

  // Broadcast media mute/camera-off state
  useEffect(() => {
    if (!socket) return;
    socket.emit('rtc:media-state', { sessionId, audio: audioEnabled, video: videoEnabled });
  }, [socket, sessionId, audioEnabled, videoEnabled]);

  useEffect(() => {
    if (!socket || !role) return;

    const onPeerReady = async () => {
      if (role === 'mentor') {
        await initiateOffer();
      }
    };

    const onOffer = async (payload: { sdp: RTCSessionDescriptionInit }) => {
      if (role !== 'student') return;
      const pc = createPeerConnection();
      setRtcState('connecting');
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      remoteDescSetRef.current = true;
      await flushIceQueue(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('rtc:answer', { sessionId, sdp: pc.localDescription });
    };

    const onAnswer = async (payload: { sdp: RTCSessionDescriptionInit }) => {
      if (role !== 'mentor' || !pcRef.current) return;
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      remoteDescSetRef.current = true;
      await flushIceQueue(pcRef.current);
    };

    const onIceCandidate = async (payload: { candidate: RTCIceCandidateInit }) => {
      if (!pcRef.current || !remoteDescSetRef.current) {
        iceQueueRef.current.push(payload.candidate);
        return;
      }
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate));
      } catch {
        // ignore
      }
    };

    const onMediaState = (payload: { audio: boolean; video: boolean }) => {
      setRemoteMediaState({ audio: payload.audio, video: payload.video });
    };

    const onRestart = async () => {
      if (role === 'mentor') {
        await initiateOffer();
      }
    };

    socket.on('rtc:peer-ready', onPeerReady);
    socket.on('rtc:offer', onOffer);
    socket.on('rtc:answer', onAnswer);
    socket.on('rtc:ice-candidate', onIceCandidate);
    socket.on('rtc:media-state', onMediaState);
    socket.on('rtc:restart', onRestart);

    // Announce readiness when socket & peer are online
    if (peerOnline) {
      socket.emit('rtc:ready', { sessionId });
      if (role === 'mentor') {
        void initiateOffer();
      }
    }

    return () => {
      socket.off('rtc:peer-ready', onPeerReady);
      socket.off('rtc:offer', onOffer);
      socket.off('rtc:answer', onAnswer);
      socket.off('rtc:ice-candidate', onIceCandidate);
      socket.off('rtc:media-state', onMediaState);
      socket.off('rtc:restart', onRestart);
    };
  }, [createPeerConnection, flushIceQueue, initiateOffer, peerOnline, role, sessionId, socket]);

  useEffect(() => {
    return () => cleanupPeerConnection();
  }, [cleanupPeerConnection]);

  const retryConnection = useCallback(() => {
    if (!socket) return;
    if (role === 'mentor') {
      void initiateOffer();
    } else {
      socket.emit('rtc:restart', { sessionId });
    }
  }, [initiateOffer, role, sessionId, socket]);

  return {
    remoteStream,
    rtcState,
    remoteMediaState,
    retryConnection,
  };
}
