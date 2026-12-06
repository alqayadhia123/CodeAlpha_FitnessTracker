-- FitTrack cloud schema. Apply only to a dedicated Supabase project after review.
create extension if not exists pgcrypto;

create table if not exists public.daily_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_date date not null,
  steps integer not null check (steps >= 0),
  calories integer check (calories is null or calories >= 0),
  sleep_hours numeric(4,2) check (sleep_hours is null or (sleep_hours >= 0 and sleep_hours <= 24)),
  weight_kg numeric(6,2) check (weight_kg is null or weight_kg > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, activity_date)
);

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_date date not null,
  title text not null check (char_length(title) between 1 and 80),
  category text not null check (category in ('cardio','strength','walking','other')),
  duration_minutes integer not null check (duration_minutes between 1 and 1440),
  calories integer check (calories is null or calories >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.daily_activities enable row level security;
alter table public.workouts enable row level security;

drop policy if exists "Users manage their own daily activities" on public.daily_activities;
drop policy if exists "Users manage their own workouts" on public.workouts;

create policy "Users manage their own daily activities"
on public.daily_activities for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users manage their own workouts"
on public.workouts for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.daily_activities to authenticated;
grant select, insert, update, delete on public.workouts to authenticated;
