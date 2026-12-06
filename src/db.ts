import Dexie, { type Table } from "dexie";
import type { AppSettings, DailyActivity, DailyGoal, Workout } from "./types";

class FitTrackDatabase extends Dexie {
  dailyActivities!: Table<DailyActivity, string>;
  workouts!: Table<Workout, string>;
  dailyGoals!: Table<DailyGoal, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super("fittrack-local");
    this.version(1).stores({
      dailyActivities: "id, date, source, [date+source], updatedAt",
      workouts: "id, date, source, updatedAt",
      dailyGoals: "id, date, updatedAt",
      settings: "id",
    });
  }
}

export const db = new FitTrackDatabase();
export const makeId = () => globalThis.crypto?.randomUUID?.() ?? "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => { const value = Math.random() * 16 | 0; return (char === "x" ? value : (value & 3 | 8)).toString(16); });
export const isoNow = () => new Date().toISOString();

export async function saveDailyActivity(input: Omit<DailyActivity, "id" | "createdAt" | "updatedAt" | "source">) {
  const existing = await db.dailyActivities.where("[date+source]").equals([input.date, "user"]).first();
  const now = isoNow();
  const record: DailyActivity = {
    ...input,
    id: existing?.id ?? makeId(),
    source: "user",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.transaction("rw", db.dailyActivities, async () => {
    await db.dailyActivities.put(record);
  });
  return record;
}

export async function saveWorkout(input: Omit<Workout, "id" | "createdAt" | "updatedAt" | "source">) {
  const now = isoNow();
  const record: Workout = { ...input, id: makeId(), source: "user", createdAt: now, updatedAt: now };
  await db.workouts.add(record);
  return record;
}

export async function setStepsGoal(stepsTarget: number) {
  const date = new Date().toISOString().slice(0, 10);
  const existing = await db.dailyGoals.where("date").equals(date).first();
  const now = isoNow();
  await db.dailyGoals.put({
    id: existing?.id ?? makeId(), date, stepsTarget,
    createdAt: existing?.createdAt ?? now, updatedAt: now,
  });
}

export async function loadDemoData() {
  const existing = await db.dailyActivities.where("source").equals("synthetic_demo").count();
  if (existing) return false;
  const today = new Date();
  const rows: DailyActivity[] = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (6 - index));
    const date = day.toISOString().slice(0, 10);
    const now = isoNow();
    return {
      id: makeId(), date, steps: 2800 + ((index * 1379) % 5200),
      calories: 110 + ((index * 23) % 170), sleepHours: 5 + (index % 4),
      source: "synthetic_demo", createdAt: now, updatedAt: now,
    };
  });
  await db.dailyActivities.bulkAdd(rows);
  return true;
}
