-- Initial schema for all planned tables, with RLS.

-- ---------- tables ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('run', 'ride')),
  difficulty text not null check (difficulty in ('easy', 'moderate', 'hard')),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  start_at timestamptz not null,
  meetup_name text not null,
  meetup_lat double precision not null check (meetup_lat between -90 and 90),
  meetup_lng double precision not null check (meetup_lng between -180 and 180),
  distance_km numeric(6, 2) not null check (distance_km > 0),
  route_path text, -- GPX file path in Storage
  max_slots integer not null check (max_slots > 0),
  no_drop boolean not null default false,
  repeat_weekly boolean not null default false,
  created_at timestamptz not null default now(),
  check (type = 'ride' or not no_drop)
);
create index on public.workouts (start_at);
create index on public.workouts (host_id);

create table public.workout_participants (
  workout_id uuid not null references public.workouts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'joined'
    check (status in ('joined', 'attended', 'no_show', 'cancelled')),
  joined_at timestamptz not null default now(),
  primary key (workout_id, user_id)
);
create index on public.workout_participants (user_id);

create table public.workout_messages (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on public.workout_messages (workout_id, created_at);

-- ---------- functions and triggers ----------

-- Profile row on first login, from Facebook metadata.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Joining (or rejoining): only before the start, and only while slots remain.
create function public.check_join() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  w public.workouts;
  taken integer;
begin
  if new.status <> 'joined' then return new; end if;
  if tg_op = 'UPDATE' then
    -- The host correcting attendance is not a new join.
    if old.status <> 'cancelled' then return new; end if;
  end if;

  -- Row lock so two people cannot take the last slot.
  select * into w from public.workouts where id = new.workout_id for update;
  if w.start_at <= now() then
    raise exception 'workout_started';
  end if;

  select count(*) into taken from public.workout_participants
  where workout_id = new.workout_id and status <> 'cancelled' and user_id <> new.user_id;
  if taken >= w.max_slots then
    raise exception 'workout_full';
  end if;
  return new;
end;
$$;

create trigger check_join
  before insert or update of status on public.workout_participants
  for each row execute function public.check_join();

-- ---------- privileges ----------
-- Column grants stop clients from rewriting ids, owners and timestamps.

revoke all on public.profiles, public.workouts, public.workout_participants,
  public.workout_messages from anon, authenticated;

grant select on public.profiles, public.workouts, public.workout_participants,
  public.workout_messages to authenticated;

grant update (full_name, avatar_url) on public.profiles to authenticated;

grant insert (host_id, type, difficulty, title, description, start_at, meetup_name,
  meetup_lat, meetup_lng, distance_km, route_path, max_slots, no_drop, repeat_weekly),
  update (type, difficulty, title, description, start_at, meetup_name,
  meetup_lat, meetup_lng, distance_km, route_path, max_slots, no_drop, repeat_weekly),
  delete on public.workouts to authenticated;

grant insert (workout_id, user_id, status), update (status)
  on public.workout_participants to authenticated;

grant insert (workout_id, user_id, body), delete on public.workout_messages to authenticated;

-- ---------- row level security ----------

alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_participants enable row level security;
alter table public.workout_messages enable row level security;

create policy "profiles: read" on public.profiles
  for select to authenticated using (true);
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "workouts: read" on public.workouts
  for select to authenticated using (true);
create policy "workouts: host creates" on public.workouts
  for insert to authenticated
  with check (host_id = (select auth.uid()) and start_at > now());
-- Frozen once started, so attendance history cannot be rewritten or erased.
create policy "workouts: host updates" on public.workouts
  for update to authenticated
  using (host_id = (select auth.uid()) and start_at > now())
  with check (host_id = (select auth.uid()) and start_at > now());
create policy "workouts: host deletes" on public.workouts
  for delete to authenticated
  using (host_id = (select auth.uid()) and start_at > now());

create policy "participants: read" on public.workout_participants
  for select to authenticated using (true);
create policy "participants: join self" on public.workout_participants
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'joined');
-- No delete policy: leaving sets status = 'cancelled'.
-- Postgres ORs permissive policies, USING and WITH CHECK separately, so each
-- WITH CHECK must repeat who is allowed, not only which values are.
create policy "participants: leave or rejoin before start" on public.workout_participants
  for update to authenticated
  using (user_id = (select auth.uid()) and status in ('joined', 'cancelled')
    and exists (select 1 from public.workouts w where w.id = workout_id and w.start_at > now()))
  with check (user_id = (select auth.uid()) and status in ('joined', 'cancelled')
    and exists (select 1 from public.workouts w where w.id = workout_id and w.start_at > now()));
create policy "participants: host marks attendance" on public.workout_participants
  for update to authenticated
  using (status <> 'cancelled'
    and exists (select 1 from public.workouts w
      where w.id = workout_id and w.host_id = (select auth.uid()) and w.start_at <= now()))
  with check (status in ('joined', 'attended', 'no_show')
    and exists (select 1 from public.workouts w
      where w.id = workout_id and w.host_id = (select auth.uid()) and w.start_at <= now()));

-- Chat: host and current participants only.
create policy "messages: members read" on public.workout_messages
  for select to authenticated using (
    exists (select 1 from public.workouts w
      where w.id = workout_messages.workout_id and w.host_id = (select auth.uid()))
    or exists (select 1 from public.workout_participants p
      where p.workout_id = workout_messages.workout_id
        and p.user_id = (select auth.uid()) and p.status <> 'cancelled')
  );
create policy "messages: members send" on public.workout_messages
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (
      exists (select 1 from public.workouts w
        where w.id = workout_messages.workout_id and w.host_id = (select auth.uid()))
      or exists (select 1 from public.workout_participants p
        where p.workout_id = workout_messages.workout_id
          and p.user_id = (select auth.uid()) and p.status <> 'cancelled')
    )
  );
create policy "messages: delete own" on public.workout_messages
  for delete to authenticated using (user_id = (select auth.uid()));

-- Prisma's own history table lives in public, so lock it away from the Data API.
-- Guarded because the table is not guaranteed to exist in a shadow database.
do $$
begin
  if to_regclass('public._prisma_migrations') is not null then
    alter table public._prisma_migrations enable row level security;
    revoke all on table public._prisma_migrations from anon, authenticated;
  end if;
end;
$$;
