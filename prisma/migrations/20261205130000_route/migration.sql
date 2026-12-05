-- Route drawn by the organizer: [[lat, lng], ...] from start to finish.
alter table public.workouts
  add column route jsonb,
  add constraint workouts_route_check check (
    route is null or (
      jsonb_typeof(route) = 'array'
      and jsonb_array_length(route) between 1 and 200
      and not jsonb_path_exists(route, 'strict $[*] ? (@.type() != "array")')
      and not jsonb_path_exists(route, 'strict $[*] ? (@.size() != 2)')
      and not jsonb_path_exists(route, 'strict $[*][*] ? (@.type() != "number")')
    )
  );

grant insert (route), update (route) on public.workouts to authenticated;
