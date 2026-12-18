'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { LANGUAGES } from '@/lib/constants';
import type { LanguageId } from '@/types';

export default function NewSessionPage() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth(true);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<LanguageId>('javascript');
  const [submitting, setSubmitting] = useState(false);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  if (user.role !== 'mentor') {
    return (
      <AppShell user={user} onSignOut={signOut}>
        <div className="rounded-xl border border-gray-800 bg-[#111827] p-8 text-center">
          <h1 className="text-xl font-bold text-white">Mentors only</h1>
          <p className="mt-2 text-sm text-gray-400">Only mentors can create new sessions.</p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.createSession({ title: title.trim(), language });
      toast.success('Session created');
      router.push(`/session/${res.session.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell user={user} onSignOut={signOut}>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="mt-6 max-w-lg rounded-xl border border-gray-800 bg-[#111827] p-6">
        <h1 className="text-xl font-bold text-white">Create a New Session</h1>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-300">
              Session Title
            </label>
            <input
              id="title"
              autoFocus
              required
              minLength={3}
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TypeScript Generics Workshop"
              className="mt-1.5 w-full rounded-lg border border-gray-700 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="language" className="block text-sm font-medium text-gray-300">
              Default Language
            </label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageId)}
              className="mt-1.5 w-full rounded-lg border border-gray-700 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create & Enter Room'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
