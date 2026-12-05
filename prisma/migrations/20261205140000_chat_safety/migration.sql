-- Stage 3: live chat, blocking and reporting.

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_id_idx on public.blocks (blocked_id);

-- Reviewed by the owner in the Supabase dashboard. Users can only add.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid references public.profiles (id) on delete set null,
  workout_id uuid references public.workouts (id) on delete set null,
  message_id uuid references public.workout_messages (id) on delete set null,
  message_body text, -- copied by the server, so it survives deletion
  reason text not null check (reason in ('spam', 'harassment', 'unsafe', 'other')),
  created_at timestamptz not null default now()
);

revoke all on public.blocks, public.reports from anon, authenticated;
grant select, insert (blocker_id, blocked_id), delete on public.blocks to authenticated;
grant insert (reporter_id, workout_id, message_id, reason) on public.reports to authenticated;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

create policy "blocks: read own" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
create policy "blocks: add own" on public.blocks
  for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "blocks: remove own" on public.blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));
create policy "reports: add own" on public.reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));

-- Not in public, so it cannot be called through the API to discover blocks.
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_blocked(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks
    where (blocker_id = auth.uid() and blocked_id = other)
       or (blocker_id = other and blocked_id = auth.uid()));
$$;

-- Blocking hides each side's activities and messages from the other.
create policy "workouts: hide blocked" on public.workouts
  as restrictive for select to authenticated using (not private.is_blocked(host_id));
create policy "messages: hide blocked" on public.workout_messages
  as restrictive for select to authenticated using (not private.is_blocked(user_id));

create function public.check_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'joined' and exists (
    select 1 from public.workouts w join public.blocks b
      on (b.blocker_id = w.host_id and b.blocked_id = new.user_id)
      or (b.blocker_id = new.user_id and b.blocked_id = w.host_id)
    where w.id = new.workout_id
  ) then
    raise exception 'workout_unavailable';
  end if;
  return new;
end;
$$;
create trigger check_block
  before insert or update of status on public.workout_participants
  for each row execute function public.check_block();

-- The server decides who and what was reported.
create function public.fill_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.message_id is not null then
    select m.user_id, m.workout_id, m.body
      into new.reported_user_id, new.workout_id, new.message_body
    from public.workout_messages m
    where m.id = new.message_id and (
      exists (select 1 from public.workouts w
        where w.id = m.workout_id and w.host_id = new.reporter_id)
      or exists (select 1 from public.workout_participants p
        where p.workout_id = m.workout_id and p.user_id = new.reporter_id
          and p.status <> 'cancelled'));
    if not found then raise exception 'report_invalid'; end if;
  else
    select w.host_id into new.reported_user_id
    from public.workouts w where w.id = new.workout_id;
    if not found then raise exception 'report_invalid'; end if;
  end if;
  return new;
end;
$$;
create trigger fill_report before insert on public.reports
  for each row execute function public.fill_report();

-- Live messages. Realtime applies the select policies to each listener.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.workout_messages;
  end if;
end;
$$;
