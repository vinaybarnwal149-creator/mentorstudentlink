'use client';

import Link from 'next/link';
import { ArrowLeft, Play, Power } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDuration } from '@/lib/utils';
import type { LanguageId, ParticipantPresence, Role, Session } from '@/types';
import { LanguageSelect } from './LanguageSelect';

export function TopBar({
  session,
  role,
  language,
  elapsedSeconds,
  participants,
  onLanguageChange,
  onStartSession,
  onEndSessionClick,
}: {
  session: Session;
  role: Role;
  language: LanguageId;
  elapsedSeconds: number;
  participants: ParticipantPresence[];
  onLanguageChange: (lang: LanguageId) => void;
  onStartSession: () => void;
  onEndSessionClick: () => void;
}) {
  return (
    <header className="flex h-14 flex-wrap items-center justify-between gap-2 border-b border-gray-800 bg-[#111827] px-3 sm:px-4">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="Back to dashboard"
          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-800 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="max-w-[160px] truncate text-sm font-semibold text-white sm:max-w-xs">
          {session.title}
        </h1>
        <StatusBadge status={session.status} />
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <LanguageSelect
          value={language}
          disabled={session.status === 'ended'}
          onChange={onLanguageChange}
        />

        <span className="hidden font-mono text-xs text-gray-400 sm:inline">
          {formatDuration(elapsedSeconds)}
        </span>

        <div className="hidden items-center gap-1.5 md:flex">
          {participants.map((p) => (
            <span
              key={p.userId}
              className="inline-flex items-center gap-1 rounded-full border border-gray-700 bg-gray-800/80 px-2 py-0.5 text-[11px] text-gray-200"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {p.fullName}
            </span>
          ))}
        </div>

        {role === 'mentor' && session.status === 'scheduled' && (
          <button
            type="button"
            onClick={onStartSession}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Play className="h-3.5 w-3.5" /> Start
          </button>
        )}

        {role === 'mentor' && session.status !== 'ended' && (
          <button
            type="button"
            onClick={onEndSessionClick}
            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
          >
            <Power className="h-3.5 w-3.5" /> End
          </button>
        )}
      </div>
    </header>
  );
}
