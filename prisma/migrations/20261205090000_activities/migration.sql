-- Stage 1: end time, finish point, "workout" type, and joining ongoing activities.

alter table public.workouts
  add column end_at timestamptz,
  add column finish_name text;

update public.workouts set end_at = start_at + interval '2 hours';

alter table public.workouts
  alter column end_at set not null,
  -- Map pins arrive in stage 2; distance is optional for general workouts.
  alter column meetup_lat drop not null,
  alter column meetup_lng drop not null,
  alter column distance_km drop not null,
  drop constraint workouts_type_check,
  add constraint workouts_type_check check (type in ('run', 'ride', 'workout')),
  add constraint workouts_end_check
    check (end_at > start_at and end_at <= start_at + interval '24 hours'),
  add constraint workouts_meetup_check
    check (char_length(btrim(meetup_name)) between 1 and 120),
  add constraint workouts_finish_check check (char_length(finish_name) <= 120);

create index workouts_end_at_idx on public.workouts (end_at);

grant insert (end_at, finish_name), update (end_at, finish_name)
  on public.workouts to authenticated;

-- Joining is allowed until the activity ends, while slots remain.
create or replace function public.check_join() returns trigger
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
  if w.end_at <= now() then
    raise exception 'workout_ended';
  end if;

  select count(*) into taken from public.workout_participants
  where workout_id = new.workout_id and status <> 'cancelled' and user_id <> new.user_id;
  if taken >= w.max_slots then
    raise exception 'workout_full';
  end if;

  -- A rejoin counts from now. Clients cannot write this column.
  new.joined_at := now();
  return new;
end;
$$;

-- Leave before the start. Someone who joined late may also leave until the end.
-- Those who joined early cannot cancel afterwards to dodge a no-show.
drop policy "participants: leave or rejoin before start" on public.workout_participants;
create policy "participants: leave or rejoin" on public.workout_participants
  for update to authenticated
  using (user_id = (select auth.uid()) and status in ('joined', 'cancelled')
    and exists (select 1 from public.workouts w where w.id = workout_id
      and w.end_at > now()
      and (status = 'cancelled' or w.start_at > now() or joined_at >= w.start_at)))
  with check (user_id = (select auth.uid()) and status in ('joined', 'cancelled')
    and exists (select 1 from public.workouts w where w.id = workout_id and w.end_at > now()));
