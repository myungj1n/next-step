-- Key dates and links for each application.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to re-run: every statement checks whether its object already exists.

-- ---------------------------------------------------------------------------
-- Key dates: interviews and other scheduled events, plus things due by a date
-- (online assessments, recorded interviews, take-homes, deadlines). They will
-- also drive reminders later.
-- ---------------------------------------------------------------------------
create table if not exists public.application_items (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  type           text not null check (type in (
                   'phone_screen', 'interview', 'final_round', 'info_session', 'coffee_chat',
                   'online_assessment', 'video_interview', 'take_home', 'prescreen',
                   'application_deadline', 'offer_deadline', 'custom')),
  title          text check (char_length(title) <= 120),
  -- The student's local calendar day and optional time, plus the time zone they
  -- were in, so a reminder job can work out the exact moment later.
  due_date       date not null,
  due_time       time,
  time_zone      text,
  link           text check (char_length(link) <= 2048),
  notes          text check (char_length(notes) <= 1000),
  done           boolean not null default false,
  completed_at   timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists application_items_application_idx
  on public.application_items (application_id, due_date);

-- ---------------------------------------------------------------------------
-- Links: candidate portals, assessment links, call links, and so on. The job
-- posting stays in applications.job_link.
-- ---------------------------------------------------------------------------
create table if not exists public.application_links (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  url            text not null check (char_length(url) <= 2048),
  label          text check (char_length(label) <= 80),
  created_at     timestamptz not null default now()
);

create index if not exists application_links_application_idx
  on public.application_links (application_id, created_at);

-- ---------------------------------------------------------------------------
-- Row Level Security: students only see and change their own rows, and can only
-- attach rows to applications they own.
-- ---------------------------------------------------------------------------
alter table public.application_items enable row level security;
alter table public.application_links enable row level security;

grant select, insert, update, delete on public.application_items to authenticated;
grant select, insert, update, delete on public.application_links to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['application_items', 'application_links'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows: select') then
      execute format($p$
        create policy "own rows: select" on public.%I
          for select to authenticated
          using (user_id = (select auth.uid()))
      $p$, t);
    end if;

    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows: insert') then
      execute format($p$
        create policy "own rows: insert" on public.%I
          for insert to authenticated
          with check (
            user_id = (select auth.uid())
            and exists (select 1 from public.applications a
                        where a.id = application_id and a.user_id = (select auth.uid()))
          )
      $p$, t);
    end if;

    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows: update') then
      execute format($p$
        create policy "own rows: update" on public.%I
          for update to authenticated
          using (user_id = (select auth.uid()))
          with check (
            user_id = (select auth.uid())
            and exists (select 1 from public.applications a
                        where a.id = application_id and a.user_id = (select auth.uid()))
          )
      $p$, t);
    end if;

    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows: delete') then
      execute format($p$
        create policy "own rows: delete" on public.%I
          for delete to authenticated
          using (user_id = (select auth.uid()))
      $p$, t);
    end if;
  end loop;
end
$$;
