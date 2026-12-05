delete from public.workouts where id::text like '00000000-0000-4000-8000-00000000000_';
-- Also removes the dummy account and its profile.
delete from auth.users where id = '00000000-0000-4000-8000-0000000000d0';
