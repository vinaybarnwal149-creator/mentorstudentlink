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

export interface ParticipantPresence {
  userId: string;
  fullName: string;
  role: Role;
  online: boolean;
}

export interface InvitePreview {
  id: string;
  title: string;
  language: LanguageId;
  mentorName: string;
  status: SessionStatus;
  state: 'joinable' | 'already_joined' | 'full' | 'ended';
}
