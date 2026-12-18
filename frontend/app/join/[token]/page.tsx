'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Code2 } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import type { InvitePreview } from '@/types';

export default function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth(true);
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .previewInvite(token)
      .then((res) => {
        setPreview(res);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Invalid or expired invite link');
      })
      .finally(() => setLoading(false));
  }, [user, token]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await api.joinSession(token);
      toast.success('Joined session!');
      router.push(`/session/${res.session.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to join session');
    } finally {
      setJoining(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <AppShell user={user} onSignOut={signOut}>
      <div className="mx-auto max-w-md rounded-xl border border-gray-800 bg-[#111827] p-8">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
          <Code2 className="h-5 w-5" />
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">
            <div className="h-6 w-2/3 animate-pulse rounded bg-gray-800" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-gray-800" />
          </div>
        ) : error || !preview ? (
          <div className="mt-4">
            <h1 className="text-xl font-bold text-white">Invalid Invite Link</h1>
            <p className="mt-2 text-sm text-gray-400">{error || 'This link may have expired.'}</p>
            <Link
              href="/dashboard"
              className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
            >
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold text-white">{preview.title}</h1>
              <StatusBadge status={preview.status} />
            </div>
            <p className="mt-2 text-sm text-gray-400">
              Hosted by <span className="font-medium text-gray-200">{preview.mentorName}</span> •{' '}
              <span className="font-mono text-xs text-indigo-300">{preview.language}</span>
            </p>

            <div className="mt-6">
              {user.role === 'mentor' ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
                  You are a mentor — only students can join via invite link.
                </div>
              ) : preview.state === 'ended' ? (
                <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-3 text-sm text-gray-300">
                  This session has already ended.
                </div>
              ) : preview.state === 'full' ? (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                  Session is full — another student has already joined.
                </div>
              ) : preview.state === 'already_joined' ? (
                <button
                  type="button"
                  onClick={() => router.push(`/session/${preview.id}`)}
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  Enter Room
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {joining ? 'Joining…' : 'Join Session'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
