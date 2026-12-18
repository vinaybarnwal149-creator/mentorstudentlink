'use client';

import Link from 'next/link';
import { ExternalLink, FileCode2, Power } from 'lucide-react';
import { CopyButton } from '@/components/common/CopyButton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { APP_URL } from '@/lib/constants';
import { formatRelativeDate } from '@/lib/utils';
import type { Role, Session } from '@/types';

export function SessionCard({
  session,
  role,
  onEndClick,
}: {
  session: Session;
  role: Role;
  onEndClick?: (session: Session) => void;
}) {
  const inviteUrl = session.inviteToken
    ? `${typeof window !== 'undefined' ? window.location.origin : APP_URL}/join/${session.inviteToken}`
    : null;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-gray-800 bg-[#111827] p-5 transition hover:border-gray-700">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold text-white">{session.title}</h3>
          <StatusBadge status={session.status} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-400">
          <span className="rounded-md border border-gray-700 bg-gray-800/70 px-2 py-0.5 font-mono text-gray-300">
            {session.language}
          </span>
          <span>•</span>
          <span>{formatRelativeDate(session.createdAt)}</span>
        </div>

        <div className="mt-3 text-xs text-gray-400">
          {role === 'mentor' ? (
            <span>
              Student:{' '}
              <span className="text-gray-200">{session.studentName || 'Waiting to join'}</span>
            </span>
          ) : (
            <span>
              Mentor: <span className="text-gray-200">{session.mentorName || 'Mentor'}</span>
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-800 pt-4">
        {session.status === 'ended' ? (
          <Link
            href={`/session/${session.id}/summary`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-gray-700"
          >
            <FileCode2 className="h-3.5 w-3.5" /> View Summary
          </Link>
        ) : (
          <Link
            href={`/session/${session.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Enter Room
          </Link>
        )}

        {role === 'mentor' && session.status !== 'ended' && inviteUrl && (
          <CopyButton
            value={inviteUrl}
            label="Invite Link"
            successMessage="Invite link copied"
          />
        )}

        {role === 'mentor' && session.status !== 'ended' && onEndClick && (
          <button
            type="button"
            onClick={() => onEndClick(session)}
            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
          >
            <Power className="h-3.5 w-3.5" /> End
          </button>
        )}
      </div>
    </div>
  );
}
