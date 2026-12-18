'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export function JoinByLinkForm() {
  const router = useRouter();
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    // Extract token if user pasted a full URL
    const match = trimmed.match(/\/join\/([^/?#]+)/);
    const token = match ? match[1] : trimmed;
    if (!token || token.length < 6) {
      toast.error('Please enter a valid invite link or token');
      return;
    }
    router.push(`/join/${encodeURIComponent(token)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Paste invite link or token…"
        className="flex-1 rounded-lg border border-gray-700 bg-[#0B0F19] px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none"
      />
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
      >
        Join <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
