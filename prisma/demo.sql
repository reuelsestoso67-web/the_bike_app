-- Demo activities, marked "[Demo]", hosted by a dummy "Demo Host" account so
-- real accounts can join them. The dummy has no password, so nobody can log in as
-- it. Run again to move times forward. Remove before public testing.

-- Token columns are '' because Supabase Auth cannot read NULL in them.
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data,
  raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000d0',
  'authenticated', 'authenticated', 'demo-host@example.com', '{}',
  '{"full_name":"Demo Host"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

with demo (i, type, difficulty, title, description, starts, hours, meetup, finish, km, slots) as (
  values
    (1, 'ride', 'easy', 'Chill sunset ride', 'Easy pace, coffee after.',
      interval '-30 minutes', 4, 'Capitol Lagoon', 'Talisay Plaza', 12, 15),
    (2, 'run', 'easy', 'Beginner 5K', 'Walk breaks welcome.',
      interval '1 day', 1, 'Bacolod Public Plaza', 'Bacolod Public Plaza', 5, 20),
    (3, 'run', 'moderate', 'Tempo run', 'Warm up together first.',
      interval '2 days', 1, 'Capitol Lagoon', null, 8, 10),
    (4, 'ride', 'hard', 'Climb day', 'Bring two bottles and spare tubes.',
      interval '3 days', 5, 'Mansilingan', 'Don Salvador Benedicto', 60, 8),
    (5, 'workout', 'easy', 'Community stretch and strength', 'Bring a mat.',
      interval '4 days', 1, 'Capitol Lagoon', null, null, 25)
)
insert into public.workouts (id, host_id, type, difficulty, title, description, start_at, end_at,
  meetup_name, finish_name, distance_km, max_slots)
select ('00000000-0000-4000-8000-00000000000' || d.i)::uuid,
  '00000000-0000-4000-8000-0000000000d0'::uuid, d.type, d.difficulty,
  '[Demo] ' || d.title, d.description, now() + d.starts,
  now() + d.starts + make_interval(hours => d.hours), d.meetup, d.finish, d.km::numeric, d.slots
from demo d
on conflict (id) do update set host_id = excluded.host_id, start_at = excluded.start_at, end_at = excluded.end_at;

-- Rough demo pins around Bacolod, not real routes.
update public.workouts w set meetup_lat = d.r[1][1], meetup_lng = d.r[1][2], route = to_jsonb(d.r)
from (values
  (1, array[[10.6765,122.9510],[10.7000,122.9600],[10.7370,122.9670]]),
  (2, array[[10.6700,122.9470],[10.6760,122.9500],[10.6700,122.9470]]),
  (3, array[[10.6765,122.9510],[10.6850,122.9560]]),
  (4, array[[10.6300,122.9780],[10.6200,123.0500],[10.5900,123.1100]]),
  (5, array[[10.6765,122.9510]])
) as d(i, r)
where w.id = ('00000000-0000-4000-8000-00000000000' || d.i)::uuid;
