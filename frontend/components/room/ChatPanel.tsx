'use client';

import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { cn, formatTime } from '@/lib/utils';
import type { ChatMessage } from '@/types';

export function ChatPanel({
  messages,
  currentUserId,
  disabled = false,
  onSend,
}: {
  messages: ChatMessage[];
  currentUserId: string;
  disabled?: boolean;
  onSend: (content: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed || disabled || sending) return;
    if (trimmed.length > 2000) {
      toast.error('Message cannot exceed 2000 characters');
      return;
    }
    setSending(true);
    const res = await onSend(trimmed);
    setSending(false);
    if (!res.ok) {
      toast.error(res.error || 'Failed to send message');
      return;
    }
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#111827]">
      <div className="border-b border-gray-800 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
        Chat
      </div>

      <div
        className="flex-1 space-y-2.5 overflow-y-auto p-3"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <p className="py-8 text-center text-xs text-gray-500">
            No messages yet. Say hello!
          </p>
        )}

        {messages.map((m) => {
          if (m.type === 'system') {
            return (
              <div key={m.id} className="py-1 text-center text-[11px] italic text-gray-500">
                {m.content} • {formatTime(m.createdAt)}
              </div>
            );
          }
          const isOwn = m.senderId === currentUserId;
          return (
            <div
              key={m.id}
              className={cn('flex flex-col', isOwn ? 'items-end' : 'items-start')}
            >
              <div className="mb-0.5 flex items-center gap-1.5 text-[11px] text-gray-400">
                <span>{isOwn ? 'You' : m.senderName || 'Participant'}</span>
                <span>{formatTime(m.createdAt)}</span>
              </div>
              <div
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-1.5 text-sm',
                  isOwn
                    ? 'bg-indigo-600 text-white'
                    : 'border border-gray-800 bg-[#0B0F19] text-gray-200',
                )}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-gray-800 p-2.5">
        <div className="flex items-end gap-2">
          <textarea
            rows={1}
            value={text}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={2000}
            placeholder={disabled ? 'Chat is disabled' : 'Type a message… (Enter to send)'}
            className="max-h-24 flex-1 resize-none rounded-lg border border-gray-700 bg-[#0B0F19] px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => void submit()}
            disabled={disabled || !text.trim() || sending}
            aria-label="Send message"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
