-- Demo activities, marked "[Demo]". Run again to move their times forward.
-- Hosted by existing accounts only: no fake users are created.
with hosts as (
  select id, row_number() over (order by created_at) - 1 as n, count(*) over () as total
  from public.profiles
),
demo (i, type, difficulty, title, description, starts, hours, meetup, finish, km, slots) as (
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
select ('00000000-0000-4000-8000-00000000000' || d.i)::uuid, h.id, d.type, d.difficulty,
  '[Demo] ' || d.title, d.description, now() + d.starts,
  now() + d.starts + make_interval(hours => d.hours), d.meetup, d.finish, d.km::numeric, d.slots
from demo d join hosts h on h.n = (d.i - 1) % h.total
on conflict (id) do update set start_at = excluded.start_at, end_at = excluded.end_at;
