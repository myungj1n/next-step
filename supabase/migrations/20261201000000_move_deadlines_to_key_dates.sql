-- Moves each application's single "deadline" into a key date (type application_deadline).
-- Run after 20261130000000_key_dates_and_links.sql, in the SQL Editor.
-- Safe to re-run: an application that already has an application_deadline key date on that
-- day is skipped.
--
-- Deadlines already in the past are marked done, so they don't show up as overdue
-- on applications that were submitted long ago.

insert into public.application_items (user_id, application_id, type, due_date, done, completed_at)
select a.user_id,
       a.id,
       'application_deadline',
       a.deadline,
       a.deadline < current_date,
       case when a.deadline < current_date then now() end
from public.applications a
where a.deadline is not null
  and not exists (
    select 1 from public.application_items i
    where i.application_id = a.id
      and i.type = 'application_deadline'
      and i.due_date = a.deadline
  );

-- The app no longer reads or writes applications.deadline. The column is kept for now so
-- this move can be undone. Once everything looks right, drop it:
--
--   alter table public.applications drop column deadline;
