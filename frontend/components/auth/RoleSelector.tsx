'use client';

import type { Role } from '@/types';
import { cn } from '@/lib/utils';

export function RoleSelector({
  value,
  onChange,
}: {
  value: Role;
  onChange: (role: Role) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-lg border border-gray-800 bg-[#0B0F19] p-1">
      {(['mentor', 'student'] as const).map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => onChange(r)}
          className={cn(
            'rounded-md py-2 text-sm font-medium capitalize transition',
            value === r
              ? 'bg-indigo-600 text-white shadow'
              : 'text-gray-400 hover:text-gray-200',
          )}
        >
          {r}
        </button>
      ))}
    </div>
  );
}
