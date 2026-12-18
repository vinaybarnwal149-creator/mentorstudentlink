export type Role = 'mentor' | 'student';
export type SessionStatus = 'scheduled' | 'active' | 'ended';
export type LanguageId =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'cpp'
  | 'c'
  | 'html'
  | 'css'
  | 'json'
  | 'sql';

export const ALLOWED_LANGUAGES: readonly LanguageId[] = [
  'javascript',
  'typescript',
  'python',
  'java',
  'cpp',
  'c',
  'html',
  'css',
  'json',
  'sql',
] as const;

export interface Profile {
  id: string;
  fullName: string;
  role: Role;
  avatarUrl?: string | null;
}

export interface Session {
  id: string;
  mentorId: string;
  studentId: string | null;
  title: string;
  language: LanguageId;
  status: SessionStatus;
  inviteToken?: string;
  createdAt: string;
  startedAt?: string | null;
  endedAt?: string | null;
  lastActivityAt?: string;
  mentorName?: string;
  studentName?: string | null;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderId: string | null;
  senderName?: string;
  type: 'user' | 'system';
  content: string;
  createdAt: string;
}

export interface CodeSnapshot {
  language: LanguageId;
  content: string;
  version: number;
}

export interface RoomParticipant {
  userId: string;
  socketId: string;
  role: Role;
  fullName: string;
}

export interface RoomState {
  sessionId: string;
  code: string;
  language: LanguageId;
  version: number;
  participants: Map<string, RoomParticipant>;
  lastActivityAt: number;
  snapshotDirty: boolean;
}
