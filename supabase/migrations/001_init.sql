-- MentorLink Initial Schema, Triggers, and RLS
create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  role text not null check (role in ('mentor','student')),
  avatar_url text,
  created_at timestamptz not null default now()
);

-- 2. Sessions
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

-- 3. Messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  type text not null default 'user' check (type in ('user','system')),
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_session_idx on public.messages(session_id, created_at);

-- 4. Code Snapshots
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

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r text;
begin
  r := coalesce(new.raw_user_meta_data->>'role', 'student');
  if r not in ('mentor','student') then r := 'student'; end if;
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)),
    r
  );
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

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_select_peers" on public.profiles
  for select using (
    exists (
      select 1 from public.sessions s
      where (s.mentor_id = auth.uid() and s.student_id = profiles.id)
         or (s.student_id = auth.uid() and s.mentor_id = profiles.id)
    )
  );

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

create policy "sessions_select_participants" on public.sessions
  for select using (auth.uid() = mentor_id or auth.uid() = student_id);

create policy "messages_select_participants" on public.messages
  for select using (
    exists (
      select 1 from public.sessions s
      where s.id = messages.session_id
        and (s.mentor_id = auth.uid() or s.student_id = auth.uid())
    )
  );

create policy "snapshots_select_participants" on public.code_snapshots
  for select using (
    exists (
      select 1 from public.sessions s
      where s.id = code_snapshots.session_id
        and (s.mentor_id = auth.uid() or s.student_id = auth.uid())
    )
  );
