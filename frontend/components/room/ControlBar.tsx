'use client';

import { Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react';
import type { ConnectionState } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';

export function ControlBar({
  audioEnabled,
  videoEnabled,
  connectionState,
  onToggleAudio,
  onToggleVideo,
  onLeave,
}: {
  audioEnabled: boolean;
  videoEnabled: boolean;
  connectionState: ConnectionState;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onLeave: () => void;
}) {
  const dotColor =
    connectionState === 'connected'
      ? 'bg-emerald-400'
      : connectionState === 'reconnecting' || connectionState === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-red-400';

  return (
    <footer className="flex h-14 items-center justify-between border-t border-gray-800 bg-[#111827] px-4">
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <span className={cn('h-2 w-2 rounded-full', dotColor)} />
        <span className="capitalize">{connectionState}</span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleAudio}
          aria-label={audioEnabled ? 'Mute microphone' : 'Unmute microphone'}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full border transition',
            audioEnabled
              ? 'border-gray-700 bg-gray-800 text-white hover:bg-gray-700'
              : 'border-red-500/40 bg-red-500/20 text-red-400 hover:bg-red-500/30',
          )}
        >
          {audioEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleVideo}
          aria-label={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full border transition',
            videoEnabled
              ? 'border-gray-700 bg-gray-800 text-white hover:bg-gray-700'
              : 'border-red-500/40 bg-red-500/20 text-red-400 hover:bg-red-500/30',
          )}
        >
          {videoEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onLeave}
          aria-label="Leave room"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-500"
        >
          <PhoneOff className="h-4 w-4" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </div>

      <div className="hidden w-24 sm:block" />
    </footer>
  );
}
