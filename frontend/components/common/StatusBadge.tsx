import { cn } from '@/lib/utils';
import type { SessionStatus } from '@/types';

export function StatusBadge({ status }: { status: SessionStatus }) {
  const styles: Record<SessionStatus, string> = {
    scheduled: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    active: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    ended: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
  };

  const labels: Record<SessionStatus, string> = {
    scheduled: 'Scheduled',
    active: 'Live',
    ended: 'Ended',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        styles[status],
      )}
    >
      {status === 'active' && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
      )}
      {labels[status]}
    </span>
  );
}
