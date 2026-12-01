-- Account names and in-app reminders.
-- Run after the two earlier migrations, in the SQL Editor. Safe to re-run.

-- ---------------------------------------------------------------------------
-- Profiles: one row per account, with the student's name and time zone.
-- Created automatically at sign-up from the name entered on the sign-up form.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text check (char_length(name) <= 80),
  -- IANA time zone ("America/Chicago"), used to time reminders.
  time_zone   text check (char_length(time_zone) <= 64),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'own profile: select') then
    create policy "own profile: select" on public.profiles
      for select to authenticated using (id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'own profile: insert') then
    create policy "own profile: insert" on public.profiles
      for insert to authenticated with check (id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'own profile: update') then
    create policy "own profile: update" on public.profiles
      for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
  end if;
end
$$;

-- New accounts get a profile, named from the sign-up form (auth metadata "name").
create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

-- Accounts made before this migration get an empty profile; the app asks for a name.
insert into public.profiles (id, name)
select u.id, nullif(trim(u.raw_user_meta_data ->> 'name'), '')
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Reminder states: what the student did with each reminder. The reminders
-- themselves are worked out from key dates and applications by the app
-- (frontend/src/services/reminderRules.js); this table only remembers
-- read / snoozed / dismissed, keyed by the reminder's stable key.
-- ---------------------------------------------------------------------------
create table if not exists public.reminder_states (
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reminder_key   text not null check (char_length(reminder_key) <= 200),
  read_at        timestamptz,
  snoozed_until  timestamptz,
  dismissed_at   timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (user_id, reminder_key)
);

alter table public.reminder_states enable row level security;
grant select, insert, update, delete on public.reminder_states to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'reminder_states' and policyname = 'own rows: all') then
    create policy "own rows: all" on public.reminder_states
      for all to authenticated
      using (user_id = (select auth.uid()))
      with check (user_id = (select auth.uid()));
  end if;
end
$$;
