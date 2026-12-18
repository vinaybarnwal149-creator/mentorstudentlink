'use client';

import { RefreshCw } from 'lucide-react';
import type { MediaErrorKind } from '@/hooks/useMediaDevices';
import type { RtcState } from '@/hooks/useWebRTC';
import { VideoTile } from './VideoTile';

export function VideoPanel({
  localStream,
  remoteStream,
  localName,
  remoteName,
  peerOnline,
  audioEnabled,
  videoEnabled,
  remoteMediaState,
  mediaError,
  rtcState,
  onRetryMedia,
  onRetryRtc,
}: {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  localName: string;
  remoteName: string;
  peerOnline: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
  remoteMediaState: { audio: boolean; video: boolean };
  mediaError: MediaErrorKind;
  rtcState: RtcState;
  onRetryMedia: () => void;
  onRetryRtc: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 bg-[#111827] p-2.5">
      {mediaError && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
          <p className="font-medium">
            {mediaError === 'permission_denied'
              ? 'Camera/mic permission denied. Allow access in your browser address bar.'
              : 'No camera or microphone found.'}
          </p>
          <button
            type="button"
            onClick={onRetryMedia}
            className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/30"
          >
            <RefreshCw className="h-3 w-3" /> Retry Media
          </button>
        </div>
      )}

      {/* Remote Video */}
      <div className="relative aspect-video w-full">
        <VideoTile
          stream={remoteStream}
          name={remoteName}
          audioOn={remoteMediaState.audio}
          videoOn={remoteMediaState.video}
          className="h-full w-full"
        />

        {!peerOnline && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/60 p-3 text-center text-xs text-gray-300 backdrop-blur-xs">
            Waiting for {remoteName} to join…
          </div>
        )}

        {peerOnline && rtcState === 'failed' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-black/75 p-3 text-center text-xs text-red-300">
            <span>Video connection failed</span>
            <button
              type="button"
              onClick={onRetryRtc}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <RefreshCw className="h-3 w-3" /> Retry Call
            </button>
          </div>
        )}
      </div>

      {/* Local Video */}
      <div className="flex items-center justify-between gap-2">
        <VideoTile
          stream={localStream}
          name={`${localName} (You)`}
          muted
          audioOn={audioEnabled}
          videoOn={videoEnabled}
          className="aspect-video h-20 w-36"
        />
        <div className="text-right text-[11px] text-gray-400">
          <div>
            Video:{' '}
            <span className="capitalize text-gray-200">
              {rtcState === 'idle' ? (peerOnline ? 'connecting' : 'waiting') : rtcState}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
