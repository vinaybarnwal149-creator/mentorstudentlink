'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { RoomShell } from '@/components/room/RoomShell';
import { useAuth } from '@/hooks/useAuth';
import { api, ApiError } from '@/lib/api';
import type { Session } from '@/types';

export default function SessionRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading: authLoading } = useAuth(true);
  const [session, setSession] = useState<Session | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .getSession(id)
      .then((res) => {
        setSession(res.session);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (err instanceof ApiError) {
          setErrorStatus(err.status);
          setErrorMsg(err.message);
        } else {
          setErrorMsg('Failed to load session');
        }
      })
      .finally(() => setLoading(false));
  }, [id, user]);

  if (authLoading || loading || !user) {
    return (
      <div className="flex h-screen flex-col bg-[#0B0F19] p-4">
        <div className="h-12 animate-pulse rounded-lg bg-[#111827]" />
        <div className="mt-4 grid flex-1 gap-4 lg:grid-cols-3">
          <div className="animate-pulse rounded-xl bg-[#111827] lg:col-span-2" />
          <div className="animate-pulse rounded-xl bg-[#111827]" />
        </div>
      </div>
    );
  }

  if (errorMsg || !session) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#0B0F19] px-4 text-center">
        <h1 className="text-2xl font-bold text-white">
          {errorStatus === 403 ? '403 — No Access' : 'Session Unavailable'}
        </h1>
        <p className="mt-2 max-w-md text-sm text-gray-400">
          {errorMsg || 'You do not have permission to view this session.'}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Back to Dashboard
        </Link>
      </main>
    );
  }

  return <RoomShell initialSession={session} user={user} />;
}
