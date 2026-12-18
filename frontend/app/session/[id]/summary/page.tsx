'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';
import { CopyButton } from '@/components/common/CopyButton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { AppShell } from '@/components/layout/AppShell';
import { CodeEditor } from '@/components/room/CodeEditor';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { LANGUAGES } from '@/lib/constants';
import { formatDuration, formatRelativeDate, formatTime } from '@/lib/utils';
import type { ChatMessage, LanguageId, Session } from '@/types';

export default function SessionSummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading: authLoading, signOut } = useAuth(true);
  const [session, setSession] = useState<Session | null>(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<LanguageId>('javascript');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([api.getSession(id), api.getCode(id), api.getMessages(id, 500)])
      .then(([sessRes, codeRes, msgRes]) => {
        setSession(sessRes.session);
        setCode(codeRes.content);
        setLanguage(codeRes.language);
        setMessages(msgRes.messages);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load summary');
      })
      .finally(() => setLoading(false));
  }, [id, user]);

  const handleDownload = () => {
    const ext = LANGUAGES.find((l) => l.id === language)?.ext ?? 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(session?.title || 'session').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  const durationSec =
    session?.startedAt && session?.endedAt
      ? Math.max(
          0,
          Math.floor(
            (new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 1000,
          ),
        )
      : 0;

  return (
    <AppShell user={user} onSignOut={signOut}>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      {loading ? (
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-[#111827]" />
      ) : error || !session ? (
        <div className="mt-6 rounded-xl border border-gray-800 bg-[#111827] p-8 text-center">
          <h1 className="text-xl font-bold text-white">Summary Unavailable</h1>
          <p className="mt-2 text-sm text-gray-400">{error || 'Session not found'}</p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-gray-800 bg-[#111827] p-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{session.title}</h1>
                <StatusBadge status={session.status} />
              </div>
              <p className="mt-2 text-sm text-gray-400">
                {formatRelativeDate(session.createdAt)} • Mentor:{' '}
                <span className="text-gray-200">{session.mentorName || 'Mentor'}</span> • Student:{' '}
                <span className="text-gray-200">{session.studentName || '—'}</span>
                {durationSec > 0 && ` • Duration: ${formatDuration(durationSec)}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <CopyButton value={code} label="Copy Code" successMessage="Code copied" />
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" /> Download Code
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-[480px] overflow-hidden rounded-xl border border-gray-800 lg:col-span-2">
              <CodeEditor value={code} language={language} readOnly />
            </div>

            <div className="flex h-[480px] flex-col rounded-xl border border-gray-800 bg-[#111827]">
              <div className="border-b border-gray-800 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Chat Transcript ({messages.length})
              </div>
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <p className="text-center text-xs text-gray-500">No messages recorded.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="text-sm">
                      {m.type === 'system' ? (
                        <p className="text-center text-xs italic text-gray-500">
                          {m.content} • {formatTime(m.createdAt)}
                        </p>
                      ) : (
                        <div>
                          <span className="font-medium text-indigo-300">
                            {m.senderName || 'Participant'}
                          </span>{' '}
                          <span className="text-[11px] text-gray-500">
                            {formatTime(m.createdAt)}
                          </span>
                          <p className="mt-0.5 whitespace-pre-wrap text-gray-200">{m.content}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
