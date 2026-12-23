-- Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.

create table public.interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  setup jsonb not null,
  turns jsonb not null,
  report jsonb,
  -- Goes up on every save, so two open tabs cannot overwrite each other.
  version integer not null default 1,
  created_at timestamptz not null default now()
);
create index interviews_user_recent on public.interviews (user_id, created_at desc);

-- One row per call to the AI, used for the daily limits.
-- A deleted account's calls stay for the rest of the day, without the person's id. Otherwise deleting the account and signing in again would reset the total.
create table public.ai_calls (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index ai_calls_user_recent on public.ai_calls (user_id, created_at desc);
create index ai_calls_recent on public.ai_calls (created_at);

-- People can read and delete their own interviews. Only the server can write scores or count calls.
alter table public.interviews enable row level security;
alter table public.ai_calls enable row level security;

revoke all on public.interviews, public.ai_calls from anon, authenticated;
grant select, delete on public.interviews to authenticated;
grant select, insert, update, delete on public.interviews, public.ai_calls to service_role;

create policy "Read own interviews" on public.interviews
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Delete own interviews" on public.interviews
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Counts one call and returns 'ok'. Returns 'user_limit' or 'total_limit' when this person, or everyone together,
-- has used up the last 24 hours' limit. The total keeps the AI bill bounded however many people sign up.
create function public.claim_ai_call(p_user_id uuid, p_limit integer, p_total_limit integer)
returns text
language plpgsql
set search_path = ''
as $$
begin
  -- One at a time, so parallel requests cannot slip past a limit.
  perform pg_advisory_xact_lock(hashtextextended('ai_calls', 0));
  delete from public.ai_calls where created_at < now() - interval '24 hours';
  if (select count(*) from public.ai_calls where user_id = p_user_id) >= p_limit then
    return 'user_limit';
  end if;
  if (select count(*) from public.ai_calls) >= p_total_limit then
    return 'total_limit';
  end if;
  insert into public.ai_calls (user_id) values (p_user_id);
  return 'ok';
end;
$$;
revoke all on function public.claim_ai_call from public, anon, authenticated;
grant execute on function public.claim_ai_call to service_role;
