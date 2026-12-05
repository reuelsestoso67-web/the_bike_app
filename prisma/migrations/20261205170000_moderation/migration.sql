-- Stage 5, part 1: reviewing reports, hiding content, suspending accounts.
-- Nothing is deleted, so every action can be undone from the SQL editor.

alter table public.workouts add column hidden boolean not null default false;
alter table public.workout_messages add column hidden boolean not null default false;
alter table public.reports
  add column resolved_at timestamptz,
  add column resolved_by uuid,
  add column resolution text check (resolution in ('dismiss', 'hide', 'suspend'));

-- Only the owner adds moderators, in the SQL editor. No API access to either table.
create table private.moderators (
  user_id uuid primary key references public.profiles (id) on delete cascade
);
create table private.suspensions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
revoke all on private.moderators, private.suspensions from public, anon, authenticated;
alter table private.moderators enable row level security;
alter table private.suspensions enable row level security;

create function private.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.moderators where user_id = auth.uid());
$$;
create function private.is_suspended() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.suspensions where user_id = auth.uid());
$$;

-- ---------- hidden content ----------
create policy "workouts: hide removed" on public.workouts
  as restrictive for select to authenticated using (not hidden);
create policy "messages: hide removed" on public.workout_messages
  as restrictive for select to authenticated using (not hidden);

-- The subquery obeys the policies above, so a hidden activity accepts nothing.
create policy "messages: only on visible activity" on public.workout_messages
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.workouts w where w.id = workout_id));

create or replace function private.is_live(workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w
    where w.id = workout and not w.hidden
      and now() >= w.start_at - interval '30 minutes' and now() < w.end_at);
$$;

create function public.check_hidden() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'joined'
    and exists (select 1 from public.workouts where id = new.workout_id and hidden) then
    raise exception 'workout_unavailable';
  end if;
  return new;
end;
$$;
create trigger check_hidden
  before insert or update of status on public.workout_participants
  for each row execute function public.check_hidden();

-- ---------- suspended accounts ----------
-- They can still read, leave, block and report, but not post or share.
create policy "workouts: suspended cannot create" on public.workouts
  as restrictive for insert to authenticated with check (not private.is_suspended());
create policy "workouts: suspended cannot edit" on public.workouts
  as restrictive for update to authenticated using (not private.is_suspended());
create policy "participants: suspended cannot join" on public.workout_participants
  as restrictive for insert to authenticated with check (not private.is_suspended());
create policy "participants: suspended may only leave" on public.workout_participants
  as restrictive for update to authenticated
  using (true) with check (status = 'cancelled' or not private.is_suspended());
create policy "messages: suspended cannot send" on public.workout_messages
  as restrictive for insert to authenticated with check (not private.is_suspended());
create policy "live: suspended cannot share" on public.live_locations
  as restrictive for insert to authenticated with check (not private.is_suspended());
create policy "live: suspended cannot move" on public.live_locations
  as restrictive for update to authenticated using (not private.is_suspended());
create policy "profiles: suspended cannot edit" on public.profiles
  as restrictive for update to authenticated using (not private.is_suspended());

-- ---------- moderator API ----------
-- Each function checks the caller itself, because it bypasses RLS.
create function public.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_moderator();
$$;

create function public.mod_reports() returns table (
  id uuid, reason text, created_at timestamptz, reporter_name text,
  reported_name text, workout_title text, message_body text
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.reason, r.created_at, a.full_name, b.full_name, w.title, r.message_body
  from public.reports r
  join public.profiles a on a.id = r.reporter_id
  left join public.profiles b on b.id = r.reported_user_id
  left join public.workouts w on w.id = r.workout_id
  where r.resolved_at is null and private.is_moderator()
  order by r.created_at
  limit 100;
$$;

create function public.mod_resolve(report uuid, action text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.reports;
begin
  if not private.is_moderator() then raise exception 'not_allowed'; end if;
  if action is null or action not in ('dismiss', 'hide', 'suspend') then
    raise exception 'bad_action';
  end if;
  select * into r from public.reports where reports.id = report for update;
  if not found then raise exception 'report_missing'; end if;

  if action = 'hide' then
    -- A message report keeps message_body even after the message is gone.
    if r.message_body is not null then
      update public.workout_messages set hidden = true where id = r.message_id;
    else
      update public.workouts set hidden = true where id = r.workout_id;
    end if;
  elsif action = 'suspend' then
    if r.reported_user_id is null
      or exists (select 1 from private.moderators m where m.user_id = r.reported_user_id) then
      raise exception 'cannot_suspend';
    end if;
    insert into private.suspensions (user_id) values (r.reported_user_id)
      on conflict do nothing;
    update public.workouts set hidden = true
      where host_id = r.reported_user_id and end_at > now();
    delete from public.live_locations where user_id = r.reported_user_id;
  end if;

  update public.reports
    set resolved_at = now(), resolved_by = auth.uid(), resolution = action
    where reports.id = report;
end;
$$;

revoke execute on function public.is_moderator(), public.mod_reports(),
  public.mod_resolve(uuid, text) from public, anon;
grant execute on function public.is_moderator(), public.mod_reports(),
  public.mod_resolve(uuid, text) to authenticated;
