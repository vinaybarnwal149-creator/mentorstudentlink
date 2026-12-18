'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { CopyButton } from '@/components/common/CopyButton';
import { api } from '@/lib/api';
import { LANGUAGES } from '@/lib/constants';
import type { LanguageId, Session } from '@/types';

export function CreateSessionDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (session: Session) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState<LanguageId>('javascript');
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{ session: Session; inviteUrl: string } | null>(
    null,
  );

  if (!open) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      toast.error('Title must be at least 3 characters');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createSession({ title: title.trim(), language });
      setCreatedResult(res);
      onCreated(res.session);
      toast.success('Session created');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create session');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setTitle('');
    setLanguage('javascript');
    setCreatedResult(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl border border-gray-800 bg-[#111827] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            {createdResult ? 'Session Ready' : 'Create New Session'}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdResult ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-gray-300">
              Share this private invite link with your student:
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-gray-700 bg-[#0B0F19] p-2.5">
              <input
                readOnly
                value={createdResult.inviteUrl}
                className="w-full bg-transparent text-xs text-gray-200 focus:outline-none"
              />
              <CopyButton value={createdResult.inviteUrl} label="Copy" successMessage="Invite link copied" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => router.push(`/session/${createdResult.session.id}`)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
              >
                Enter Room
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div>
              <label htmlFor="session-title" className="block text-sm font-medium text-gray-300">
                Session Title
              </label>
              <input
                id="session-title"
                autoFocus
                required
                minLength={3}
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. React Hooks Deep-Dive"
                className="mt-1.5 w-full rounded-lg border border-gray-700 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="session-lang" className="block text-sm font-medium text-gray-300">
                Default Language
              </label>
              <select
                id="session-lang"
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

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {submitting ? 'Creating…' : 'Create Session'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
