import type { LanguageId } from '@/types';

export const LANGUAGES: { id: LanguageId; label: string; ext: string }[] = [
  { id: 'javascript', label: 'JavaScript', ext: 'js' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts' },
  { id: 'python', label: 'Python', ext: 'py' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'cpp', label: 'C++', ext: 'cpp' },
  { id: 'c', label: 'C', ext: 'c' },
  { id: 'html', label: 'HTML', ext: 'html' },
  { id: 'css', label: 'CSS', ext: 'css' },
  { id: 'json', label: 'JSON', ext: 'json' },
  { id: 'sql', label: 'SQL', ext: 'sql' },
];

const isHostedBrowser =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1';

function resolveHostedUrl(raw: string | undefined, localFallback: string, varName: string): string {
  const cleaned = raw?.trim().replace(/\/+$/, '');
  if (isHostedBrowser) {
    if (!cleaned || !cleaned.startsWith('https://') || cleaned.includes('localhost') || cleaned.includes('127.0.0.1')) {
      console.error(`${varName} must be an https:// non-localhost URL in hosted production.`);
      return '';
    }
    return cleaned;
  }
  return cleaned || localFallback;
}

export const API_URL = resolveHostedUrl(
  process.env.NEXT_PUBLIC_API_URL,
  'http://localhost:4000',
  'NEXT_PUBLIC_API_URL',
);

export const SOCKET_URL = resolveHostedUrl(
  process.env.NEXT_PUBLIC_SOCKET_URL,
  'http://localhost:4000',
  'NEXT_PUBLIC_SOCKET_URL',
);

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
