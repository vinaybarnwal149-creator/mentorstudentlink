import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ChatMessage,
  CodeSnapshot,
  LanguageId,
  Profile,
  Role,
  Session,
  SessionStatus,
} from '../types/index.js';

export interface DataStore {
  verifyToken(token: string): Promise<Profile | null>;
  getProfile(userId: string): Promise<Profile | null>;
  updateProfile(userId: string, data: { fullName?: string; avatarUrl?: string | null }): Promise<Profile | null>;

  createSession(input: { mentorId: string; title: string; language: LanguageId }): Promise<Session>;
  listSessionsForUser(userId: string, status?: SessionStatus): Promise<Session[]>;
  getSessionById(id: string): Promise<Session | null>;
  getSessionByInviteToken(token: string): Promise<Session | null>;
  bindStudentToSession(sessionId: string, studentId: string): Promise<Session>;
  startSession(sessionId: string): Promise<Session>;
  endSession(sessionId: string): Promise<Session>;
  touchSessionActivity(sessionId: string): Promise<void>;
  findStaleActiveOrScheduledSessions(idleCutoffIso: string, maxAgeCutoffIso: string): Promise<Session[]>;

  listMessages(sessionId: string, limit: number): Promise<ChatMessage[]>;
  createMessage(input: {
    sessionId: string;
    senderId: string | null;
    type: 'user' | 'system';
    content: string;
  }): Promise<ChatMessage>;

  getLatestSnapshot(sessionId: string): Promise<CodeSnapshot | null>;
  saveSnapshot(input: {
    sessionId: string;
    language: LanguageId;
    content: string;
    version: number;
    createdBy?: string | null;
  }): Promise<void>;
}

export class SupabaseDataStore implements DataStore {
  constructor(private readonly db: SupabaseClient) {}

  async verifyToken(token: string): Promise<Profile | null> {
    const { data, error } = await this.db.auth.getUser(token);
    if (error || !data.user) return null;
    const profile = await this.getProfile(data.user.id);
    if (profile) return profile;
    // Fallback if trigger hasn't settled yet
    const roleMeta = data.user.user_metadata?.role === 'mentor' ? 'mentor' : 'student';
    const nameMeta =
      typeof data.user.user_metadata?.full_name === 'string' && data.user.user_metadata.full_name.trim()
        ? data.user.user_metadata.full_name.trim()
        : (data.user.email?.split('@')[0] ?? 'User');
    return { id: data.user.id, fullName: nameMeta, role: roleMeta, avatarUrl: null };
  }

  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.db
      .from('profiles')
      .select('id, full_name, role, avatar_url')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      fullName: data.full_name,
      role: data.role as Role,
      avatarUrl: data.avatar_url,
    };
  }

  async updateProfile(
    userId: string,
    input: { fullName?: string; avatarUrl?: string | null },
  ): Promise<Profile | null> {
    const patch: Record<string, unknown> = {};
    if (input.fullName !== undefined) patch.full_name = input.fullName;
    if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl;
    const { data, error } = await this.db
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select('id, full_name, role, avatar_url')
      .single();
    if (error || !data) return null;
    return {
      id: data.id,
      fullName: data.full_name,
      role: data.role as Role,
      avatarUrl: data.avatar_url,
    };
  }

  private mapSession(row: Record<string, unknown>): Session {
    const mentor = row.mentor as { full_name?: string } | null | undefined;
    const student = row.student as { full_name?: string } | null | undefined;
    return {
      id: String(row.id),
      mentorId: String(row.mentor_id),
      studentId: row.student_id ? String(row.student_id) : null,
      title: String(row.title),
      language: row.language as LanguageId,
      status: row.status as SessionStatus,
      inviteToken: row.invite_token ? String(row.invite_token) : undefined,
      createdAt: String(row.created_at),
      startedAt: row.started_at ? String(row.started_at) : null,
      endedAt: row.ended_at ? String(row.ended_at) : null,
      lastActivityAt: row.last_activity_at ? String(row.last_activity_at) : undefined,
      mentorName: mentor?.full_name,
      studentName: student?.full_name ?? null,
    };
  }

  async createSession(input: {
    mentorId: string;
    title: string;
    language: LanguageId;
  }): Promise<Session> {
    const inviteToken = crypto.randomBytes(24).toString('base64url');
    const { data, error } = await this.db
      .from('sessions')
      .insert({
        mentor_id: input.mentorId,
        title: input.title,
        language: input.language,
        invite_token: inviteToken,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to create session');
    return this.mapSession(data);
  }

  async listSessionsForUser(userId: string, status?: SessionStatus): Promise<Session[]> {
    let query = this.db
      .from('sessions')
      .select(
        '*, mentor:profiles!sessions_mentor_id_fkey(full_name), student:profiles!sessions_student_id_fkey(full_name)',
      )
      .or(`mentor_id.eq.${userId},student_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    if (status) {
      query = query.eq('status', status);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((row) => this.mapSession(row));
  }

  async getSessionById(id: string): Promise<Session | null> {
    const { data, error } = await this.db
      .from('sessions')
      .select(
        '*, mentor:profiles!sessions_mentor_id_fkey(full_name), student:profiles!sessions_student_id_fkey(full_name)',
      )
      .eq('id', id)
      .maybeSingle();
    if (error || !data) return null;
    return this.mapSession(data);
  }

  async getSessionByInviteToken(token: string): Promise<Session | null> {
    const { data, error } = await this.db
      .from('sessions')
      .select(
        '*, mentor:profiles!sessions_mentor_id_fkey(full_name), student:profiles!sessions_student_id_fkey(full_name)',
      )
      .eq('invite_token', token)
      .maybeSingle();
    if (error || !data) return null;
    return this.mapSession(data);
  }

  async bindStudentToSession(sessionId: string, studentId: string): Promise<Session> {
    const { data, error } = await this.db
      .from('sessions')
      .update({ student_id: studentId, last_activity_at: new Date().toISOString() })
      .eq('id', sessionId)
      .select(
        '*, mentor:profiles!sessions_mentor_id_fkey(full_name), student:profiles!sessions_student_id_fkey(full_name)',
      )
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to join session');
    return this.mapSession(data);
  }

  async startSession(sessionId: string): Promise<Session> {
    const now = new Date().toISOString();
    const { data, error } = await this.db
      .from('sessions')
      .update({ status: 'active', started_at: now, last_activity_at: now })
      .eq('id', sessionId)
      .select(
        '*, mentor:profiles!sessions_mentor_id_fkey(full_name), student:profiles!sessions_student_id_fkey(full_name)',
      )
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to start session');
    return this.mapSession(data);
  }

  async endSession(sessionId: string): Promise<Session> {
    const now = new Date().toISOString();
    const { data, error } = await this.db
      .from('sessions')
      .update({ status: 'ended', ended_at: now, last_activity_at: now })
      .eq('id', sessionId)
      .select(
        '*, mentor:profiles!sessions_mentor_id_fkey(full_name), student:profiles!sessions_student_id_fkey(full_name)',
      )
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to end session');
    return this.mapSession(data);
  }

  async touchSessionActivity(sessionId: string): Promise<void> {
    await this.db
      .from('sessions')
      .update({ last_activity_at: new Date().toISOString() })
      .eq('id', sessionId);
  }

  async findStaleActiveOrScheduledSessions(
    idleCutoffIso: string,
    maxAgeCutoffIso: string,
  ): Promise<Session[]> {
    const { data, error } = await this.db
      .from('sessions')
      .select('*')
      .in('status', ['scheduled', 'active'])
      .or(`last_activity_at.lt.${idleCutoffIso},created_at.lt.${maxAgeCutoffIso}`);
    if (error || !data) return [];
    return data.map((row) => this.mapSession(row));
  }

  async listMessages(sessionId: string, limit: number): Promise<ChatMessage[]> {
    const { data, error } = await this.db
      .from('messages')
      .select('*, sender:profiles!messages_sender_id_fkey(full_name)')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(limit);
    if (error || !data) return [];
    return data.map((row) => ({
      id: String(row.id),
      sessionId: String(row.session_id),
      senderId: row.sender_id ? String(row.sender_id) : null,
      senderName: (row.sender as { full_name?: string } | null)?.full_name ?? undefined,
      type: row.type as 'user' | 'system',
      content: String(row.content),
      createdAt: String(row.created_at),
    }));
  }

  async createMessage(input: {
    sessionId: string;
    senderId: string | null;
    type: 'user' | 'system';
    content: string;
  }): Promise<ChatMessage> {
    const { data, error } = await this.db
      .from('messages')
      .insert({
        session_id: input.sessionId,
        sender_id: input.senderId,
        type: input.type,
        content: input.content,
      })
      .select('*, sender:profiles!messages_sender_id_fkey(full_name)')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to save message');
    return {
      id: String(data.id),
      sessionId: String(data.session_id),
      senderId: data.sender_id ? String(data.sender_id) : null,
      senderName: (data.sender as { full_name?: string } | null)?.full_name ?? undefined,
      type: data.type as 'user' | 'system',
      content: String(data.content),
      createdAt: String(data.created_at),
    };
  }

  async getLatestSnapshot(sessionId: string): Promise<CodeSnapshot | null> {
    const { data, error } = await this.db
      .from('code_snapshots')
      .select('language, content, version')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return {
      language: data.language as LanguageId,
      content: data.content,
      version: data.version,
    };
  }

  async saveSnapshot(input: {
    sessionId: string;
    language: LanguageId;
    content: string;
    version: number;
    createdBy?: string | null;
  }): Promise<void> {
    await this.db.from('code_snapshots').insert({
      session_id: input.sessionId,
      language: input.language,
      content: input.content,
      version: input.version,
      created_by: input.createdBy ?? null,
    });
  }
}

/**
 * In-memory DataStore for automated tests and local development when Supabase
 * credentials are not yet configured.
 */
export class MemoryDataStore implements DataStore {
  public profiles = new Map<string, Profile>();
  public tokens = new Map<string, string>(); // token -> userId
  public sessions = new Map<string, Session>();
  public messages = new Map<string, ChatMessage[]>();
  public snapshots = new Map<string, CodeSnapshot[]>();

  seedUser(token: string, profile: Profile): void {
    this.profiles.set(profile.id, profile);
    this.tokens.set(token, profile.id);
  }

  async verifyToken(token: string): Promise<Profile | null> {
    const userId = this.tokens.get(token);
    if (!userId) return null;
    return this.profiles.get(userId) ?? null;
  }

  async getProfile(userId: string): Promise<Profile | null> {
    return this.profiles.get(userId) ?? null;
  }

  async updateProfile(
    userId: string,
    data: { fullName?: string; avatarUrl?: string | null },
  ): Promise<Profile | null> {
    const existing = this.profiles.get(userId);
    if (!existing) return null;
    const updated: Profile = {
      ...existing,
      fullName: data.fullName ?? existing.fullName,
      avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : existing.avatarUrl,
    };
    this.profiles.set(userId, updated);
    return updated;
  }

  async createSession(input: {
    mentorId: string;
    title: string;
    language: LanguageId;
  }): Promise<Session> {
    const now = new Date().toISOString();
    const mentor = this.profiles.get(input.mentorId);
    const session: Session = {
      id: crypto.randomUUID(),
      mentorId: input.mentorId,
      studentId: null,
      title: input.title,
      language: input.language,
      status: 'scheduled',
      inviteToken: crypto.randomBytes(24).toString('base64url'),
      createdAt: now,
      startedAt: null,
      endedAt: null,
      lastActivityAt: now,
      mentorName: mentor?.fullName,
      studentName: null,
    };
    this.sessions.set(session.id, session);
    return session;
  }

  async listSessionsForUser(userId: string, status?: SessionStatus): Promise<Session[]> {
    return Array.from(this.sessions.values())
      .filter((s) => (s.mentorId === userId || s.studentId === userId) && (!status || s.status === status))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getSessionById(id: string): Promise<Session | null> {
    return this.sessions.get(id) ?? null;
  }

  async getSessionByInviteToken(token: string): Promise<Session | null> {
    for (const s of this.sessions.values()) {
      if (s.inviteToken === token) return s;
    }
    return null;
  }

  async bindStudentToSession(sessionId: string, studentId: string): Promise<Session> {
    const s = this.sessions.get(sessionId);
    if (!s) throw new Error('Session not found');
    const student = this.profiles.get(studentId);
    const updated: Session = {
      ...s,
      studentId,
      studentName: student?.fullName ?? null,
      lastActivityAt: new Date().toISOString(),
    };
    this.sessions.set(sessionId, updated);
    return updated;
  }

  async startSession(sessionId: string): Promise<Session> {
    const s = this.sessions.get(sessionId);
    if (!s) throw new Error('Session not found');
    const now = new Date().toISOString();
    const updated: Session = {
      ...s,
      status: 'active',
      startedAt: s.startedAt ?? now,
      lastActivityAt: now,
    };
    this.sessions.set(sessionId, updated);
    return updated;
  }

  async endSession(sessionId: string): Promise<Session> {
    const s = this.sessions.get(sessionId);
    if (!s) throw new Error('Session not found');
    const now = new Date().toISOString();
    const updated: Session = {
      ...s,
      status: 'ended',
      endedAt: s.endedAt ?? now,
      lastActivityAt: now,
    };
    this.sessions.set(sessionId, updated);
    return updated;
  }

  async touchSessionActivity(sessionId: string): Promise<void> {
    const s = this.sessions.get(sessionId);
    if (s) {
      s.lastActivityAt = new Date().toISOString();
    }
  }

  async findStaleActiveOrScheduledSessions(
    idleCutoffIso: string,
    maxAgeCutoffIso: string,
  ): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter(
      (s) =>
        s.status !== 'ended' &&
        ((s.lastActivityAt ?? s.createdAt) < idleCutoffIso || s.createdAt < maxAgeCutoffIso),
    );
  }

  async listMessages(sessionId: string, limit: number): Promise<ChatMessage[]> {
    const list = this.messages.get(sessionId) ?? [];
    return list.slice(-limit);
  }

  async createMessage(input: {
    sessionId: string;
    senderId: string | null;
    type: 'user' | 'system';
    content: string;
  }): Promise<ChatMessage> {
    const sender = input.senderId ? this.profiles.get(input.senderId) : null;
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      sessionId: input.sessionId,
      senderId: input.senderId,
      senderName: sender?.fullName,
      type: input.type,
      content: input.content,
      createdAt: new Date().toISOString(),
    };
    const list = this.messages.get(input.sessionId) ?? [];
    list.push(msg);
    this.messages.set(input.sessionId, list);
    return msg;
  }

  async getLatestSnapshot(sessionId: string): Promise<CodeSnapshot | null> {
    const list = this.snapshots.get(sessionId) ?? [];
    return list.length > 0 ? list[list.length - 1]! : null;
  }

  async saveSnapshot(input: {
    sessionId: string;
    language: LanguageId;
    content: string;
    version: number;
  }): Promise<void> {
    const list = this.snapshots.get(input.sessionId) ?? [];
    list.push({
      language: input.language,
      content: input.content,
      version: input.version,
    });
    this.snapshots.set(input.sessionId, list);
  }
}
