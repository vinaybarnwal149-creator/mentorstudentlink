# 04 — Database & API Documentation

## 1. ER Diagram
```
auth.users (Supabase) 1───1 profiles
profiles 1───* sessions (as mentor_id)
profiles 1───* sessions (as student_id, nullable)
sessions 1───* messages
sessions 1───* code_snapshots
profiles 1───* messages (sender_id, nullable for system messages)
```
```mermaid
erDiagram
  PROFILES ||--o{ SESSIONS : "mentors"
  PROFILES ||--o{ SESSIONS : "attends"
  SESSIONS ||--o{ MESSAGES : has
  SESSIONS ||--o{ CODE_SNAPSHOTS : has
  PROFILES ||--o{ MESSAGES : sends
  PROFILES {
    uuid id PK
    text full_name
    text role
    text avatar_url
    timestamptz created_at
  }
  SESSIONS {
    uuid id PK
    uuid mentor_id FK
    uuid student_id FK
    text title
    text language
    text status
    text invite_token
    timestamptz created_at
    timestamptz started_at
    timestamptz ended_at
    timestamptz last_activity_at
  }
  MESSAGES {
    uuid id PK
    uuid session_id FK
    uuid sender_id FK
    text type
    text content
    timestamptz created_at
  }
  CODE_SNAPSHOTS {
    uuid id PK
    uuid session_id FK
    text language
    text content
    int version
    uuid created_by FK
    timestamptz created_at
  }
```
> The `users` table from the roadmap is Supabase's built-in `auth.users`; `profiles` extends it.

## 2. SQL Migration — `supabase/migrations/001_init.sql`
```sql
-- Extensions
create extension if not exists "pgcrypto";

-- Enums as constrained text
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  role text not null check (role in ('mentor','student')),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 3 and 80),
  language text not null default 'javascript',
  status text not null default 'scheduled' check (status in ('scheduled','active','ended')),
  invite_token text not null unique,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz,
  last_activity_at timestamptz not null default now(),
  constraint mentor_not_student check (mentor_id <> student_id)
);
create index sessions_mentor_idx on public.sessions(mentor_id, created_at desc);
create index sessions_student_idx on public.sessions(student_id, created_at desc);
create index sessions_status_idx on public.sessions(status);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  type text not null default 'user' check (type in ('user','system')),
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_session_idx on public.messages(session_id, created_at);

create table public.code_snapshots (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  language text not null,
  content text not null default '',
  version int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index code_snapshots_session_idx on public.code_snapshots(session_id, created_at desc);

-- Auto-create profile on signup (role & name come from signup metadata)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r text;
begin
  r := coalesce(new.raw_user_meta_data->>'role', 'student');
  if r not in ('mentor','student') then r := 'student'; end if;
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)), r);
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.messages enable row level security;
alter table public.code_snapshots enable row level security;

-- profiles: read own + read participants of shared sessions; update own name/avatar only (not role)
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_select_peers" on public.profiles for select using (
  exists (select 1 from public.sessions s
          where (s.mentor_id = auth.uid() and s.student_id = profiles.id)
             or (s.student_id = auth.uid() and s.mentor_id = profiles.id))
);
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- sessions: participants can read; all writes go through the backend (service role bypasses RLS)
create policy "sessions_select_participants" on public.sessions for select
  using (auth.uid() = mentor_id or auth.uid() = student_id);

-- messages & snapshots: participants can read; writes via backend only
create policy "messages_select_participants" on public.messages for select using (
  exists (select 1 from public.sessions s where s.id = messages.session_id
          and (s.mentor_id = auth.uid() or s.student_id = auth.uid())));
create policy "snapshots_select_participants" on public.code_snapshots for select using (
  exists (select 1 from public.sessions s where s.id = code_snapshots.session_id
          and (s.mentor_id = auth.uid() or s.student_id = auth.uid())));

-- Optional storage bucket for avatars (create in dashboard or via SQL):
-- insert into storage.buckets (id, name, public) values ('avatars','avatars', true);
```
Notes: the backend uses the **service-role key** for writes (it bypasses RLS) and enforces authorization in code. The frontend only reads through the backend API (preferred) or limited Supabase reads allowed by the policies above.

## 3. Domain Rules
- Session status machine: `scheduled → active → ended` (no reversal). `ended` is terminal.
- `student_id` set once; join is idempotent for the same student; a different student → 409.
- A mentor cannot join as student; a student cannot create sessions (403).
- `invite_token`: `crypto.randomBytes(24).toString('base64url')`.
- Allowed language ids: `javascript, typescript, python, java, cpp, c, html, css, json, sql` (single source of truth in shared constants).

## 4. REST API (base URL = `NEXT_PUBLIC_API_URL`, prefix `/api`)
All routes except `/health` require `Authorization: Bearer <Supabase access token>`. Responses are JSON. Errors use the shape:
```json
{ "error": { "code": "FORBIDDEN", "message": "Human readable message", "details": {} } }
```
Common codes: `UNAUTHORIZED 401`, `FORBIDDEN 403`, `NOT_FOUND 404`, `VALIDATION_ERROR 422`, `CONFLICT 409`, `RATE_LIMITED 429`, `INTERNAL 500`.

| # | Method & Path | Role | Description |
|---|---|---|---|
| 1 | `GET /health` | public | `{ status:"ok", uptime }` |
| 2 | `GET /api/me` | any | Current profile `{ id, fullName, role, avatarUrl }` |
| 3 | `PATCH /api/me` | any | Update `fullName`, `avatarUrl` |
| 4 | `POST /api/sessions` | mentor | Create session. Body `{ title, language? }` → `201 { session, inviteUrl }` |
| 5 | `GET /api/sessions?status=` | any | List sessions where the user is mentor or student (optional status filter) |
| 6 | `GET /api/sessions/:id` | participant | Session details + participants' names |
| 7 | `GET /api/sessions/invite/:token` | student | Preview `{ id, title, mentorName, status, state: "joinable"\|"already_joined"\|"full"\|"ended" }` |
| 8 | `POST /api/sessions/join` | student | Body `{ token }` → binds the student → `{ session }` (409 if full, 410 if ended) |
| 9 | `POST /api/sessions/:id/start` | mentor | `scheduled → active`, sets `started_at` (idempotent) |
| 10 | `POST /api/sessions/:id/end` | mentor | → `ended`, sets `ended_at`, saves a final snapshot, emits socket `session:ended` |
| 11 | `GET /api/sessions/:id/messages?limit=200` | participant | Chat history (ascending) |
| 12 | `GET /api/sessions/:id/code` | participant | Latest snapshot `{ language, content, version }` (live room state wins if the room is hot) |
| 13 | `GET /api/ice-servers` | any | `{ iceServers: [{urls, username?, credential?}] }` built from env |

### Example payloads
`POST /api/sessions` request
```json
{ "title": "React hooks deep-dive", "language": "typescript" }
```
response `201`
```json
{
  "session": { "id": "uuid", "title": "React hooks deep-dive", "language": "typescript",
               "status": "scheduled", "inviteToken": "…", "createdAt": "…" },
  "inviteUrl": "https://app.example.com/join/…"
}
```
`GET /api/sessions/invite/:token` response
```json
{ "id": "uuid", "title": "React hooks deep-dive", "mentorName": "Asha", "status": "scheduled", "state": "joinable" }
```

## 5. Socket.io Events
**Connection:** `io(SOCKET_URL, { auth: { token }, transports: ['websocket','polling'] })`. Server middleware verifies the JWT and attaches `socket.data.user = { id, role, fullName }`.

### Client → Server
| Event | Payload | Behavior |
|---|---|---|
| `room:join` | `{ sessionId }` | Validate membership & status ≠ ended; join `session:{id}`; reply via ack `{ ok, state }` where `state = { code, language, version, participants, status }`; broadcast `presence:update`; insert system message |
| `room:leave` | `{ sessionId }` | Leave room; broadcast presence; system message |
| `code:change` | `{ sessionId, content, version }` | LWW update; emit `code:update` to the others; mark the snapshot dirty |
| `code:language` | `{ sessionId, language }` | Validate; update; emit `code:language` to the others |
| `chat:send` | `{ sessionId, content }` | Validate/rate-limit; persist; emit `chat:message` to all in the room (ack `{ok}`) |
| `rtc:ready` | `{ sessionId }` | Peer has media ready → server notifies the other peer (`rtc:peer-ready`) so the mentor can offer |
| `rtc:offer` | `{ sessionId, sdp }` | Relay to the other participant |
| `rtc:answer` | `{ sessionId, sdp }` | Relay |
| `rtc:ice-candidate` | `{ sessionId, candidate }` | Relay |
| `rtc:media-state` | `{ sessionId, audio, video }` | Relay |
| `rtc:restart` | `{ sessionId }` | Ask the mentor to renegotiate (after refresh/failure) |

### Server → Client
| Event | Payload |
|---|---|
| `presence:update` | `{ participants: [{ userId, fullName, role, online }] }` |
| `code:update` | `{ content, version, authorId }` |
| `code:language` | `{ language, authorId }` |
| `chat:message` | `{ id, sessionId, senderId, senderName, type, content, createdAt }` |
| `session:started` | `{ startedAt }` |
| `session:ended` | `{ endedAt, reason: "ended_by_mentor"\|"timeout" }` |
| `session:replaced` | `{}` (same user connected elsewhere) |
| `rtc:peer-ready`, `rtc:offer`, `rtc:answer`, `rtc:ice-candidate`, `rtc:media-state`, `rtc:restart` | relayed payloads with `fromUserId` |
| `error:event` | `{ code, message }` |

Server must reject any room event if `socket.data.joinedSessions` does not include `sessionId`.

## 6. Shared Types (put in `frontend/types` and mirror in `backend/src/types`)
```ts
export type Role = 'mentor' | 'student';
export type SessionStatus = 'scheduled' | 'active' | 'ended';
export type LanguageId = 'javascript'|'typescript'|'python'|'java'|'cpp'|'c'|'html'|'css'|'json'|'sql';
export interface Profile { id: string; fullName: string; role: Role; avatarUrl?: string | null }
export interface Session { id: string; mentorId: string; studentId: string | null; title: string;
  language: LanguageId; status: SessionStatus; inviteToken?: string; createdAt: string;
  startedAt?: string | null; endedAt?: string | null }
export interface ChatMessage { id: string; sessionId: string; senderId: string | null; senderName?: string;
  type: 'user' | 'system'; content: string; createdAt: string }
```
(Remember: `inviteToken` is only returned to the mentor.)

## 7. Manual API test checklist
Create → preview → join → duplicate join by another student (expect 409) → start → fetch messages → end → join an ended session (expect 410) → access by a stranger (expect 403).
