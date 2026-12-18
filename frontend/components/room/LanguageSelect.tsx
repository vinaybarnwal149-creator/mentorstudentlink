'use client';

import { LANGUAGES } from '@/lib/constants';
import type { LanguageId } from '@/types';

export function LanguageSelect({
  value,
  disabled = false,
  onChange,
}: {
  value: LanguageId;
  disabled?: boolean;
  onChange: (lang: LanguageId) => void;
}) {
  return (
    <select
      aria-label="Select programming language"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as LanguageId)}
      className="rounded-lg border border-gray-700 bg-[#0B0F19] px-2.5 py-1 text-xs font-medium text-gray-200 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
    >
      {LANGUAGES.map((l) => (
        <option key={l.id} value={l.id}>
          {l.label}
        </option>
      ))}
    </select>
  );
}
