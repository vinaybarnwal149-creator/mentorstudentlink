'use client';

import Link from 'next/link';
import { Code2, LayoutDashboard, LogOut, Settings } from 'lucide-react';
import type { Profile } from '@/types';

export function AppShell({
  user,
  onSignOut,
  children,
}: {
  user: Profile;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <header className="border-b border-gray-800 bg-[#111827]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2.5 text-lg font-bold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Code2 className="h-4 w-4" />
              </span>
              <span>MentorLink</span>
            </Link>
            <nav className="hidden items-center gap-4 text-sm sm:flex">
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 text-gray-300 hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-1.5 text-gray-300 hover:text-white"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-300 sm:inline-flex">
              {user.role}
            </span>
            <span className="text-sm font-medium text-gray-200">{user.fullName}</span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-300 hover:bg-gray-800 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
