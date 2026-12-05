alter table public.profiles
  add column bio text not null default '',
  add constraint profiles_bio_check check (char_length(bio) <= 300),
  add constraint profiles_name_check check (char_length(full_name) <= 100) not valid;

grant update (bio) on public.profiles to authenticated;
