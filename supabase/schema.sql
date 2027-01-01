-- ==============================================================================
-- TeamTracks — Production Supabase Schema (PostgreSQL + RLS + Realtime + Storage)
-- ==============================================================================
-- Run this entire script once in Supabase Dashboard -> SQL Editor -> New Query.
-- Enforces strict team isolation and ZERO Super Admin visibility into internal
-- team chats, threads, decisions, workspace items, modules, and uploaded files.
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Tables
-- ------------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  university text not null default '',
  interested_domain text not null default '',
  interested_domains text[] not null default '{}',
  future_goal text not null default '',
  global_role text not null default 'user' check (global_role in ('user', 'super_admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  initials text not null default 'TM',
  color text not null default '#2563EB',
  mode text not null default 'student' check (mode in ('student', 'startup', 'research')),
  plan text not null default 'free' check (plan in ('free', 'pro')),
  invite_code text unique default upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8)),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'co-leader', 'member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table if not exists public.workspace_items (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('Projects', 'Tasks', 'Learning', 'Research', 'Resources', 'Chat')),
  done boolean not null default false,
  detail text not null default '',
  author text,
  assignee text,
  deadline text,
  tags text[] default '{}',
  votes integer not null default 0,
  progress integer not null default 0,
  is_decision boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  channel text not null default 'general',
  author text not null,
  avatar text not null default 'TM',
  text text not null default '',
  pinned boolean not null default false,
  is_decision boolean not null default false,
  attachment jsonb,
  poll jsonb,
  uid uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.task_threads (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  item_id uuid not null references public.workspace_items (id) on delete cascade,
  author text not null,
  text text not null,
  uid uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  requested_by text not null,
  action text not null,
  target text not null,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  uid uuid references auth.users (id) on delete set null,
  decided_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.team_modules (
  team_id uuid not null references public.teams (id) on delete cascade,
  module_key text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (team_id, module_key)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  team_id uuid references public.teams (id) on delete cascade,
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. Indexes
-- ------------------------------------------------------------------------------

create index if not exists idx_team_members_user_id on public.team_members (user_id);
create index if not exists idx_workspace_items_team_created on public.workspace_items (team_id, created);
create index if not exists idx_chat_messages_team_channel_created on public.chat_messages (team_id, channel, created_at);
create index if not exists idx_task_threads_team_item on public.task_threads (team_id, item_id, created_at);
create index if not exists idx_approval_requests_team_created on public.approval_requests (team_id, created_at desc);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, read, created_at desc);

-- ------------------------------------------------------------------------------
-- 3. Security Helper Functions (STRICT: no super_admin bypass on team content)
-- ------------------------------------------------------------------------------

create or replace function public.is_team_member(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_members tm
    where tm.team_id = target_team_id
      and tm.user_id = auth.uid()
  );
$$;

create or replace function public.get_team_role(target_team_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select tm.role
  from public.team_members tm
  where tm.team_id = target_team_id
    and tm.user_id = auth.uid()
  limit 1;
$$;

-- Auto-create profile when a new user registers via Email or Google OAuth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-assign team creator as 'leader' inside team_members
create or replace function public.handle_new_team()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is not null then
    insert into public.team_members (team_id, user_id, role)
    values (new.id, new.created_by, 'leader')
    on conflict (team_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_team_created on public.teams;
create trigger on_team_created
  after insert on public.teams
  for each row execute function public.handle_new_team();

-- ------------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- ------------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.workspace_items enable row level security;
alter table public.chat_messages enable row level security;
alter table public.task_threads enable row level security;
alter table public.approval_requests enable row level security;
alter table public.team_modules enable row level security;
alter table public.notifications enable row level security;

-- profiles: users manage their own profile; teammates can read basic profiles in shared teams
drop policy if exists "profiles_select_self_or_teammate" on public.profiles;
create policy "profiles_select_self_or_teammate" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1
      from public.team_members a
      join public.team_members b on a.team_id = b.team_id
      where a.user_id = auth.uid()
        and b.user_id = profiles.id
    )
  );

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and global_role = (select p.global_role from public.profiles p where p.id = auth.uid()));

-- teams: strictly visible only to members of the team
drop policy if exists "teams_select_member" on public.teams;
create policy "teams_select_member" on public.teams
  for select using (public.is_team_member(id));

drop policy if exists "teams_insert_auth" on public.teams;
create policy "teams_insert_auth" on public.teams
  for insert with check (auth.uid() is not null and created_by = auth.uid());

drop policy if exists "teams_update_leader" on public.teams;
create policy "teams_update_leader" on public.teams
  for update using (public.get_team_role(id) = 'leader')
  with check (public.get_team_role(id) = 'leader');

drop policy if exists "teams_delete_leader" on public.teams;
create policy "teams_delete_leader" on public.teams
  for delete using (public.get_team_role(id) = 'leader');

-- team_members
drop policy if exists "team_members_select_member" on public.team_members;
create policy "team_members_select_member" on public.team_members
  for select using (public.is_team_member(team_id));

drop policy if exists "team_members_manage_leader" on public.team_members;
create policy "team_members_manage_leader" on public.team_members
  for all using (public.get_team_role(team_id) = 'leader')
  with check (public.get_team_role(team_id) = 'leader');

-- workspace_items (STRICT team isolation — ZERO super_admin visibility)
drop policy if exists "workspace_items_member_select" on public.workspace_items;
create policy "workspace_items_member_select" on public.workspace_items
  for select using (public.is_team_member(team_id));

drop policy if exists "workspace_items_member_insert" on public.workspace_items;
create policy "workspace_items_member_insert" on public.workspace_items
  for insert with check (public.is_team_member(team_id));

drop policy if exists "workspace_items_member_update" on public.workspace_items;
create policy "workspace_items_member_update" on public.workspace_items
  for update using (public.is_team_member(team_id))
  with check (public.is_team_member(team_id));

drop policy if exists "workspace_items_leader_delete" on public.workspace_items;
create policy "workspace_items_leader_delete" on public.workspace_items
  for delete using (public.get_team_role(team_id) in ('leader', 'co-leader'));

-- chat_messages (STRICT team isolation — ZERO super_admin visibility)
drop policy if exists "chat_messages_member_select" on public.chat_messages;
create policy "chat_messages_member_select" on public.chat_messages
  for select using (public.is_team_member(team_id));

drop policy if exists "chat_messages_member_insert" on public.chat_messages;
create policy "chat_messages_member_insert" on public.chat_messages
  for insert with check (public.is_team_member(team_id));

drop policy if exists "chat_messages_member_update" on public.chat_messages;
create policy "chat_messages_member_update" on public.chat_messages
  for update using (public.is_team_member(team_id))
  with check (public.is_team_member(team_id));

drop policy if exists "chat_messages_leader_delete" on public.chat_messages;
create policy "chat_messages_leader_delete" on public.chat_messages
  for delete using (uid = auth.uid() or public.get_team_role(team_id) = 'leader');

-- task_threads (STRICT team isolation)
drop policy if exists "task_threads_member_select" on public.task_threads;
create policy "task_threads_member_select" on public.task_threads
  for select using (public.is_team_member(team_id));

drop policy if exists "task_threads_member_insert" on public.task_threads;
create policy "task_threads_member_insert" on public.task_threads
  for insert with check (public.is_team_member(team_id));

-- approval_requests (Co-Leaders request, ONLY Leaders decide)
drop policy if exists "approval_requests_member_select" on public.approval_requests;
create policy "approval_requests_member_select" on public.approval_requests
  for select using (public.is_team_member(team_id));

drop policy if exists "approval_requests_member_insert" on public.approval_requests;
create policy "approval_requests_member_insert" on public.approval_requests
  for insert with check (public.is_team_member(team_id) and status = 'pending');

drop policy if exists "approval_requests_leader_update" on public.approval_requests;
create policy "approval_requests_leader_update" on public.approval_requests
  for update using (public.get_team_role(team_id) = 'leader')
  with check (public.get_team_role(team_id) = 'leader');

-- team_modules (STRICT team isolation)
drop policy if exists "team_modules_member_all" on public.team_modules;
create policy "team_modules_member_all" on public.team_modules
  for all using (public.is_team_member(team_id))
  with check (public.is_team_member(team_id));

-- notifications (owner-only)
drop policy if exists "notifications_owner_all" on public.notifications;
create policy "notifications_owner_all" on public.notifications
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 5. Realtime Publication
-- ------------------------------------------------------------------------------

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'teams',
    'team_members',
    'workspace_items',
    'chat_messages',
    'task_threads',
    'approval_requests',
    'team_modules',
    'notifications'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- ------------------------------------------------------------------------------
-- 6. Storage Bucket & Strict Team-Scoped Policies (10 MB limit, Free Tier)
-- ------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('team-attachments', 'team-attachments', false, 10485760)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760;

drop policy if exists "team_attachments_read_member" on storage.objects;
create policy "team_attachments_read_member" on storage.objects
  for select using (
    bucket_id = 'team-attachments'
    and (storage.foldername(name))[1] = 'teams'
    and public.is_team_member(((storage.foldername(name))[2])::uuid)
  );

drop policy if exists "team_attachments_upload_member" on storage.objects;
create policy "team_attachments_upload_member" on storage.objects
  for insert with check (
    bucket_id = 'team-attachments'
    and (storage.foldername(name))[1] = 'teams'
    and public.is_team_member(((storage.foldername(name))[2])::uuid)
  );

drop policy if exists "team_attachments_delete_leader" on storage.objects;
create policy "team_attachments_delete_leader" on storage.objects
  for delete using (
    bucket_id = 'team-attachments'
    and (storage.foldername(name))[1] = 'teams'
    and public.get_team_role(((storage.foldername(name))[2])::uuid) = 'leader'
  );
