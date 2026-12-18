import { Code2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-gray-800/80 bg-[#0B0F19] py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-gray-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-indigo-400" />
          <span>MentorLink — 1-on-1 Live Coding Platform</span>
        </div>
        <div className="flex items-center gap-4">
          <span>© {new Date().getFullYear()} MentorLink</span>
        </div>
      </div>
    </footer>
  );
}
