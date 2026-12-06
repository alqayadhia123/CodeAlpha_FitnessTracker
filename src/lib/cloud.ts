import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { db, isoNow } from "../db";
import type { DailyActivity, Workout } from "../types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudEnabled = Boolean(url && key);
export const supabase: SupabaseClient | null = cloudEnabled ? createClient(url!, key!) : null;

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUp(email: string, password: string) {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  return supabase.auth.signUp({ email, password });
}

export async function signOut() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function syncLocalData() {
  if (!supabase) throw new Error("Cloud sync is not configured.");
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Sign in before syncing.");
  const settings = await db.settings.get("app");
  if (settings?.cloudOwnerId && settings.cloudOwnerId !== user.id) {
    throw new Error("This device is linked to another cloud account. Export your data before switching accounts.");
  }

  const localActivities = await db.dailyActivities.where("source").equals("user").toArray();
  const localWorkouts = await db.workouts.where("source").equals("user").toArray();
  const { data: remoteActivities, error: activityError } = await supabase
    .from("daily_activities").select("*").eq("user_id", user.id);
  if (activityError) throw activityError;
  const { data: remoteWorkouts, error: workoutError } = await supabase
    .from("workouts").select("*").eq("user_id", user.id);
  if (workoutError) throw workoutError;

  const activityMap = new Map((remoteActivities ?? []).map((item) => [item.id, item] as const));
  const remoteByDate = new Map((remoteActivities ?? []).map((item) => [item.activity_date, item] as const));
  const matchedRemoteIds = new Set<string>();

  for (const local of localActivities) {
    const remote = activityMap.get(local.id) ?? remoteByDate.get(local.date);
    if (!remote) {
      const payload = {
        id: local.id, user_id: user.id, activity_date: local.date,
        steps: local.steps, calories: local.calories ?? null,
        sleep_hours: local.sleepHours ?? null, weight_kg: local.weightKg ?? null,
        notes: local.notes ?? null, updated_at: local.updatedAt,
      };
      const { error } = await supabase.from("daily_activities").upsert(payload, { onConflict: "user_id,activity_date" });
      if (error) throw error;
      continue;
    }

    matchedRemoteIds.add(remote.id);
    const normalizedLocal = { ...local, id: remote.id };
    if (local.id !== remote.id) await db.dailyActivities.delete(local.id);

    if (local.updatedAt >= remote.updated_at) {
      await db.dailyActivities.put(normalizedLocal);
      const payload = {
        id: remote.id, user_id: user.id, activity_date: local.date,
        steps: local.steps, calories: local.calories ?? null,
        sleep_hours: local.sleepHours ?? null, weight_kg: local.weightKg ?? null,
        notes: local.notes ?? null, updated_at: local.updatedAt,
      };
      const { error } = await supabase.from("daily_activities").upsert(payload, { onConflict: "user_id,activity_date" });
      if (error) throw error;
    } else {
      await db.dailyActivities.put({
        ...normalizedLocal, date: remote.activity_date, steps: remote.steps,
        calories: remote.calories ?? undefined, sleepHours: remote.sleep_hours ?? undefined,
        weightKg: remote.weight_kg ?? undefined, notes: remote.notes ?? undefined,
        createdAt: remote.created_at, updatedAt: remote.updated_at,
      });
    }
  }

  for (const remote of remoteActivities ?? []) {
    if (!matchedRemoteIds.has(remote.id)) {
      await db.dailyActivities.put({
        id: remote.id, date: remote.activity_date, steps: remote.steps,
        calories: remote.calories ?? undefined, sleepHours: remote.sleep_hours ?? undefined,
        weightKg: remote.weight_kg ?? undefined, notes: remote.notes ?? undefined,
        source: "user", createdAt: remote.created_at, updatedAt: remote.updated_at,
      } as DailyActivity);
    }
  }

  const localWorkoutMap = new Map(localWorkouts.map((item) => [item.id, item]));
  for (const remote of remoteWorkouts ?? []) {
    const local = localWorkoutMap.get(remote.id);
    if (!local || remote.updated_at > local.updatedAt) {
      await db.workouts.put({
        id: remote.id, date: remote.workout_date, title: remote.title,
        category: remote.category, durationMinutes: remote.duration_minutes,
        calories: remote.calories ?? undefined, notes: remote.notes ?? undefined,
        source: "user", createdAt: remote.created_at, updatedAt: remote.updated_at,
      } as Workout);
    }
  }
  for (const local of localWorkouts) {
    const remote = (remoteWorkouts ?? []).find((item) => item.id === local.id);
    if (!remote || local.updatedAt >= remote.updated_at) {
      const { error } = await supabase.from("workouts").upsert({
        id: local.id, user_id: user.id, workout_date: local.date, title: local.title,
        category: local.category, duration_minutes: local.durationMinutes,
        calories: local.calories ?? null, notes: local.notes ?? null,
        created_at: local.createdAt, updated_at: local.updatedAt,
      });
      if (error) throw error;
    }
  }
  const now = isoNow();
  await db.settings.put({ id: "app", language: settings?.language ?? "ar", cloudOwnerId: user.id, updatedAt: now });
  return { activities: localActivities.length, workouts: localWorkouts.length };
}
