-- =============================================================
-- DANGER Messenger — Schema (idempotent, safe to re-run)
-- =============================================================

create extension if not exists "uuid-ossp";

-- ─────────────────────────────────────────
-- TABLES
-- ─────────────────────────────────────────

create table if not exists public.profiles (
  id            uuid references auth.users on delete cascade primary key,
  username      text unique not null,
  display_name  text not null,
  avatar_url    text,
  status        text default 'online',
  bio           text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create table if not exists public.conversations (
  id          uuid default uuid_generate_v4() primary key,
  type        text not null check (type in ('direct','group','channel')),
  name        text,
  description text,
  avatar_url  text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create table if not exists public.conversation_members (
  id              uuid default uuid_generate_v4() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  user_id         uuid references public.profiles(id)      on delete cascade not null,
  role            text default 'member' check (role in ('admin','member')),
  joined_at       timestamptz default now(),
  unique (conversation_id, user_id)
);

create table if not exists public.messages (
  id              uuid default uuid_generate_v4() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id       uuid references public.profiles(id)      on delete set null,
  content         text,
  image_url       text,
  type            text default 'text' check (type in ('text','image','system')),
  is_favorited    boolean default false,
  reply_to        uuid references public.messages(id) on delete set null,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create table if not exists public.reactions (
  id         uuid default uuid_generate_v4() primary key,
  message_id uuid references public.messages(id)  on delete cascade not null,
  user_id    uuid references public.profiles(id)  on delete cascade not null,
  emoji      text not null,
  created_at timestamptz default now(),
  unique (message_id, user_id, emoji)
);

create table if not exists public.favorites (
  id         uuid default uuid_generate_v4() primary key,
  user_id    uuid references public.profiles(id)  on delete cascade not null,
  message_id uuid references public.messages(id)  on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, message_id)
);

-- ─────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────

alter table public.profiles             enable row level security;
alter table public.conversations        enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages             enable row level security;
alter table public.reactions            enable row level security;
alter table public.favorites            enable row level security;

-- profiles
drop policy if exists "p_profiles_select" on public.profiles;
drop policy if exists "p_profiles_insert" on public.profiles;
drop policy if exists "p_profiles_update" on public.profiles;

create policy "p_profiles_select" on public.profiles
  for select using (true);

create policy "p_profiles_insert" on public.profiles
  for insert with check (auth.uid() = id);

create policy "p_profiles_update" on public.profiles
  for update using (auth.uid() = id);

-- conversations
drop policy if exists "p_conv_select" on public.conversations;
drop policy if exists "p_conv_insert" on public.conversations;
drop policy if exists "p_conv_update" on public.conversations;

create policy "p_conv_select" on public.conversations
  for select using (
    exists (
      select 1 from public.conversation_members
      where conversation_id = conversations.id and user_id = auth.uid()
    )
  );

create policy "p_conv_insert" on public.conversations
  for insert with check (auth.uid() = created_by);

create policy "p_conv_update" on public.conversations
  for update using (
    exists (
      select 1 from public.conversation_members
      where conversation_id = conversations.id
        and user_id = auth.uid()
        and role = 'admin'
    )
  );

-- conversation_members
drop policy if exists "p_cm_select" on public.conversation_members;
drop policy if exists "p_cm_insert" on public.conversation_members;
drop policy if exists "p_cm_delete" on public.conversation_members;

create policy "p_cm_select" on public.conversation_members
  for select using (
    exists (
      select 1 from public.conversation_members cm2
      where cm2.conversation_id = conversation_members.conversation_id
        and cm2.user_id = auth.uid()
    )
  );

create policy "p_cm_insert" on public.conversation_members
  for insert with check (auth.uid() is not null);

create policy "p_cm_delete" on public.conversation_members
  for delete using (user_id = auth.uid());

-- messages
drop policy if exists "p_msg_select" on public.messages;
drop policy if exists "p_msg_insert" on public.messages;
drop policy if exists "p_msg_update" on public.messages;

create policy "p_msg_select" on public.messages
  for select using (
    exists (
      select 1 from public.conversation_members
      where conversation_id = messages.conversation_id and user_id = auth.uid()
    )
  );

create policy "p_msg_insert" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversation_members
      where conversation_id = messages.conversation_id and user_id = auth.uid()
    )
  );

create policy "p_msg_update" on public.messages
  for update using (auth.uid() = sender_id);

-- reactions
drop policy if exists "p_rxn_select" on public.reactions;
drop policy if exists "p_rxn_insert" on public.reactions;
drop policy if exists "p_rxn_delete" on public.reactions;

create policy "p_rxn_select" on public.reactions
  for select using (
    exists (
      select 1
      from public.messages m
      join public.conversation_members cm on cm.conversation_id = m.conversation_id
      where m.id = reactions.message_id and cm.user_id = auth.uid()
    )
  );

create policy "p_rxn_insert" on public.reactions
  for insert with check (auth.uid() = user_id);

create policy "p_rxn_delete" on public.reactions
  for delete using (user_id = auth.uid());

-- favorites
drop policy if exists "p_fav_select" on public.favorites;
drop policy if exists "p_fav_insert" on public.favorites;
drop policy if exists "p_fav_delete" on public.favorites;

create policy "p_fav_select" on public.favorites
  for select using (user_id = auth.uid());

create policy "p_fav_insert" on public.favorites
  for insert with check (user_id = auth.uid());

create policy "p_fav_delete" on public.favorites
  for delete using (user_id = auth.uid());

-- ─────────────────────────────────────────
-- STORAGE
-- ─────────────────────────────────────────

insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true)
  on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
  values ('chat-images', 'chat-images', true)
  on conflict (id) do update set public = true;

drop policy if exists "p_stor_av_sel"  on storage.objects;
drop policy if exists "p_stor_av_ins"  on storage.objects;
drop policy if exists "p_stor_ci_sel"  on storage.objects;
drop policy if exists "p_stor_ci_ins"  on storage.objects;

create policy "p_stor_av_sel" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "p_stor_av_ins" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.uid() is not null);

create policy "p_stor_ci_sel" on storage.objects
  for select using (bucket_id = 'chat-images');

create policy "p_stor_ci_ins" on storage.objects
  for insert with check (bucket_id = 'chat-images' and auth.uid() is not null);

-- ─────────────────────────────────────────
-- TRIGGER — auto-create profile on signup
-- ─────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'username',
      'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
    ),
    coalesce(
      new.raw_user_meta_data->>'display_name',
      new.raw_user_meta_data->>'username',
      'User'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────

create index if not exists idx_messages_conv_id   on public.messages(conversation_id);
create index if not exists idx_messages_created   on public.messages(created_at desc);
create index if not exists idx_cm_user_id         on public.conversation_members(user_id);
create index if not exists idx_cm_conv_id         on public.conversation_members(conversation_id);
create index if not exists idx_reactions_msg_id   on public.reactions(message_id);
create index if not exists idx_favorites_user_id  on public.favorites(user_id);
create index if not exists idx_profiles_username  on public.profiles(username);
