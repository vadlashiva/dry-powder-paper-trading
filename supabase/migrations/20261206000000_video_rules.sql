-- PaperRally "Test a YouTube strategy": the video-rule Edge Function reads a trading video
-- with Gemini and turns it into Rule tester settings.
-- Run once in Supabase -> SQL Editor (safe to re-run). Only the Edge Function (service role)
-- reads or writes these tables, so RLS is on with no policies.

-- One row per YouTube video already read, so the same video is never paid for twice.
create table if not exists public.video_rules (
  video_id   text primary key,
  result     jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.video_rules enable row level security;

-- Videos read per user per IST day, for the daily limit.
create table if not exists public.video_rule_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);
alter table public.video_rule_usage enable row level security;
