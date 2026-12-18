'use client';

import { useEffect, useRef } from 'react';
import { MicOff, VideoOff } from 'lucide-react';
import { cn, getInitials } from '@/lib/utils';

export function VideoTile({
  stream,
  name,
  muted = false,
  audioOn = true,
  videoOn = true,
  className,
}: {
  stream: MediaStream | null;
  name: string;
  muted?: boolean;
  audioOn?: boolean;
  videoOn?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream;
  }, [stream]);

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-xl border border-gray-800 bg-[#0B0F19]',
        className,
      )}
    >
      {stream && videoOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600/20 text-sm font-bold text-indigo-300">
            {getInitials(name)}
          </div>
          <span className="text-xs text-gray-400">{name}</span>
        </div>
      )}

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm">
        <span>{name}</span>
        {!audioOn && <MicOff className="h-3 w-3 text-red-400" />}
        {!videoOn && <VideoOff className="h-3 w-3 text-amber-400" />}
      </div>
    </div>
  );
}
