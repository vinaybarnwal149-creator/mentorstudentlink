'use client';

import dynamic from 'next/dynamic';
import type { LanguageId } from '@/types';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#0B0F19] text-sm text-gray-400">
      Loading editor…
    </div>
  ),
});

export function CodeEditor({
  value,
  language,
  readOnly = false,
  onChange,
}: {
  value: string;
  language: LanguageId;
  readOnly?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <div className="h-full w-full overflow-hidden bg-[#1e1e1e]">
      <MonacoEditor
        height="100%"
        language={language}
        value={value}
        theme="vs-dark"
        onChange={(val) => onChange?.(val ?? '')}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: 'var(--font-mono), monospace',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
        }}
      />
    </div>
  );
}
