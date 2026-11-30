-- PaperRally morning reminders: phones that opted in get a web-push notification
-- at 9:00 AM IST on NSE trading days ("Market opens in 15 minutes...").
-- Run once in Supabase -> SQL Editor (safe to re-run).

-- One row per phone/browser that turned reminders on.
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  lang       text not null default 'en' check (lang in ('en', 'hi', 'kn')),
  created_at timestamptz not null default now(),
  last_sent  timestamptz
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

drop policy if exists "push: read own" on public.push_subscriptions;
create policy "push: read own" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "push: insert own" on public.push_subscriptions;
create policy "push: insert own" on public.push_subscriptions
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "push: update own" on public.push_subscriptions;
create policy "push: update own" on public.push_subscriptions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "push: delete own" on public.push_subscriptions;
create policy "push: delete own" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

-- Server-only settings: the VAPID key pair and the key the daily job uses to call the
-- send-reminders function. RLS on with no policies, so only the service role can read it.
create table if not exists public.push_config (
  id            int primary key default 1 check (id = 1),
  vapid_public  text not null,
  vapid_private text not null,
  vapid_subject text not null default 'mailto:support@paperrally.in',
  cron_key      text not null default encode(extensions.gen_random_bytes(24), 'hex')
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
-- Fill the keys once (not stored in this file):
--   insert into public.push_config (vapid_public, vapid_private) values ('<public>', '<private>');

-- Daily job: 03:30 UTC = 9:00 AM IST, Monday to Friday. The function itself skips NSE holidays.
create extension if not exists pg_net;
create extension if not exists pg_cron;
select cron.unschedule('pr-morning-reminders') where exists (select 1 from cron.job where jobname = 'pr-morning-reminders');
select cron.schedule(
  'pr-morning-reminders',
  '30 3 * * 1-5',
  $job$
  select net.http_post(
    url     := 'https://qfzepvorvvajqpnfwceq.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'x-cron-key', (select cron_key from public.push_config where id = 1)),
    body    := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);
