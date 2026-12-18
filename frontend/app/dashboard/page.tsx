'use client';

import { useCallback, useEffect, useState } from 'react';
import { Code2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CreateSessionDialog } from '@/components/dashboard/CreateSessionDialog';
import { JoinByLinkForm } from '@/components/dashboard/JoinByLinkForm';
import { SessionCard } from '@/components/dashboard/SessionCard';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import type { Session, SessionStatus } from '@/types';

type FilterTab = 'all' | SessionStatus;

export default function DashboardPage() {
  const { user, loading: authLoading, signOut } = useAuth(true);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<FilterTab>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [sessionToEnd, setSessionToEnd] = useState<Session | null>(null);
  const [ending, setEnding] = useState(false);

  const loadSessions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.listSessions();
      setSessions(res.sessions);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleEndSession = async () => {
    if (!sessionToEnd) return;
    setEnding(true);
    try {
      await api.endSession(sessionToEnd.id);
      toast.success('Session ended');
      setSessionToEnd(null);
      await loadSessions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to end session');
    } finally {
      setEnding(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  const filtered =
    tab === 'all' ? sessions : sessions.filter((s) => s.status === tab);

  return (
    <AppShell user={user} onSignOut={signOut}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome, {user.fullName}</h1>
          <p className="mt-1 text-sm text-gray-400">
            {user.role === 'mentor'
              ? 'Create a session and share the invite link with your student.'
              : 'Join a mentor session with an invite link or resume an existing one.'}
          </p>
        </div>

        {user.role === 'mentor' && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Create Session
          </button>
        )}
      </div>

      {user.role === 'student' && (
        <div className="mt-6 rounded-xl border border-gray-800 bg-[#111827] p-5">
          <h2 className="text-sm font-semibold text-white">Join with invite link</h2>
          <p className="mt-1 text-xs text-gray-400">
            Paste the invite URL or token shared by your mentor.
          </p>
          <div className="mt-3">
            <JoinByLinkForm />
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mt-6 flex gap-2 border-b border-gray-800 pb-3">
        {(['all', 'active', 'scheduled', 'ended'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
              tab === t
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
            }`}
          >
            {t === 'active' ? 'Live' : t}
          </button>
        ))}
      </div>

      {/* Sessions Grid */}
      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border border-gray-800 bg-[#111827]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-800 bg-[#111827]/50 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
            <Code2 className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-white">No sessions yet</h3>
          <p className="mt-1 max-w-sm text-sm text-gray-400">
            {user.role === 'mentor'
              ? 'Create your first 1-on-1 coding session to get started.'
              : 'Paste an invite link above to join your mentor.'}
          </p>
          {user.role === 'mentor' && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" /> Create Session
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              role={user.role}
              onEndClick={(sess) => setSessionToEnd(sess)}
            />
          ))}
        </div>
      )}

      <CreateSessionDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(newSess) => setSessions((prev) => [newSess, ...prev])}
      />

      <ConfirmDialog
        open={Boolean(sessionToEnd)}
        title="End this session?"
        description="All participants will be disconnected and the room will become read-only."
        confirmLabel="End Session"
        danger
        loading={ending}
        onConfirm={handleEndSession}
        onCancel={() => setSessionToEnd(null)}
      />
    </AppShell>
  );
}
