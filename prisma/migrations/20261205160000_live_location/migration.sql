-- Stage 4: live location. Latest position only, no history.

create table public.live_locations (
  workout_id uuid not null,
  user_id uuid not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy real check (accuracy >= 0), -- metres
  updated_at timestamptz not null default now(),
  primary key (workout_id, user_id),
  constraint live_locations_workout_id_fkey foreign key (workout_id)
    references public.workouts (id) on delete cascade,
  constraint live_locations_user_id_fkey foreign key (user_id)
    references public.profiles (id) on delete cascade
);
create index live_locations_user_id_idx on public.live_locations (user_id);

revoke all on public.live_locations from anon, authenticated;
-- updated_at is not writable: the server sets it. The ids are updatable only
-- because an upsert rewrites them; the policies still pin them to the caller.
grant select, delete,
  insert (workout_id, user_id, lat, lng, accuracy),
  update (workout_id, user_id, lat, lng, accuracy)
  on public.live_locations to authenticated;
alter table public.live_locations enable row level security;

-- Host or current participant.
create function private.is_member(workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w
      where w.id = workout and w.host_id = auth.uid())
    or exists (select 1 from public.workout_participants p
      where p.workout_id = workout and p.user_id = auth.uid() and p.status <> 'cancelled');
$$;

-- Sharing runs from 30 minutes before the start until the end.
create function private.is_live(workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w
    where w.id = workout and now() >= w.start_at - interval '30 minutes' and now() < w.end_at);
$$;

-- Own row always (needed to upsert and delete). Others: members only, while the
-- activity is live, positions under 15 minutes old, and never across a block.
create policy "live: read" on public.live_locations
  for select to authenticated using (
    user_id = (select auth.uid())
    or (private.is_member(workout_id) and private.is_live(workout_id)
      and updated_at > now() - interval '15 minutes' and not private.is_blocked(user_id))
  );
create policy "live: share own" on public.live_locations
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and private.is_member(workout_id) and private.is_live(workout_id));
create policy "live: move own" on public.live_locations
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
    and private.is_member(workout_id) and private.is_live(workout_id));
create policy "live: stop own" on public.live_locations
  for delete to authenticated using (user_id = (select auth.uid()));

-- Server time, and sweep out positions left behind by dropped phones.
create function public.stamp_live_location() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  delete from public.live_locations where updated_at < now() - interval '1 hour';
  return new;
end;
$$;
create trigger stamp_live_location
  before insert or update on public.live_locations
  for each row execute function public.stamp_live_location();

-- Leaving an activity removes the position at once.
create function public.drop_live_location() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.live_locations
  where workout_id = new.workout_id and user_id = new.user_id;
  return new;
end;
$$;
create trigger drop_live_location
  after update of status on public.workout_participants
  for each row when (new.status = 'cancelled')
  execute function public.drop_live_location();
