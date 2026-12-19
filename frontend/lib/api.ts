import { API_URL } from './constants';
import { createClient } from './supabase/client';
import type { ChatMessage, InvitePreview, LanguageId, Profile, Session, SessionStatus } from '@/types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function getAccessToken(): Promise<string | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) {
    throw new ApiError(
      500,
      'CONFIG_ERROR',
      'NEXT_PUBLIC_API_URL is not configured in the deployment environment.',
    );
  }
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let code = 'INTERNAL';
    let message = res.statusText || 'Request failed';
    try {
      const body = await res.json();
      if (body?.error) {
        code = body.error.code || code;
        message = body.error.message || message;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

export const api = {
  signup: (data: { fullName: string; email: string; password: string; role: 'mentor' | 'student' }) =>
    apiFetch<{ user: { id: string; email: string; fullName: string; role: 'mentor' | 'student' } }>(
      '/api/auth/signup',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
    ),
  me: () => apiFetch<Profile>('/api/me'),
  updateMe: (data: { fullName?: string; avatarUrl?: string | null }) =>
    apiFetch<Profile>('/api/me', { method: 'PATCH', body: JSON.stringify(data) }),
  listSessions: (status?: SessionStatus) =>
    apiFetch<{ sessions: Session[] }>(`/api/sessions${status ? `?status=${status}` : ''}`),
  createSession: (data: { title: string; language: LanguageId }) =>
    apiFetch<{ session: Session; inviteUrl: string }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getSession: (id: string) => apiFetch<{ session: Session }>(`/api/sessions/${id}`),
  previewInvite: (token: string) =>
    apiFetch<InvitePreview>(`/api/sessions/invite/${encodeURIComponent(token)}`),
  joinSession: (token: string) =>
    apiFetch<{ session: Session }>('/api/sessions/join', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  startSession: (id: string) =>
    apiFetch<{ session: Session }>(`/api/sessions/${id}/start`, { method: 'POST' }),
  endSession: (id: string) =>
    apiFetch<{ session: Session }>(`/api/sessions/${id}/end`, { method: 'POST' }),
  getMessages: (id: string, limit = 200) =>
    apiFetch<{ messages: ChatMessage[] }>(`/api/sessions/${id}/messages?limit=${limit}`),
  getCode: (id: string) =>
    apiFetch<{ language: LanguageId; content: string; version: number }>(`/api/sessions/${id}/code`),
  getIceServers: () => apiFetch<{ iceServers: RTCIceServer[] }>('/api/ice-servers'),
};
