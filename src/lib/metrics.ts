import type { DailyActivity } from "../types";

export function average(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

export function getStepProgress(steps: number, target: number): number {
  if (!Number.isFinite(steps) || !Number.isFinite(target) || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((steps / target) * 100)));
}

export function getWeekStart(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const day = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - day);
  return result;
}

export function summarizeActivities(rows: DailyActivity[]) {
  const userRows = rows.filter((row) => row.source === "user");
  return {
    days: userRows.length,
    steps: userRows.reduce((sum, row) => sum + row.steps, 0),
    averageSteps: Math.round(average(userRows.map((row) => row.steps))),
    caloriesReported: userRows.reduce((sum, row) => sum + (row.calories ?? 0), 0),
    sleepAverage: Number(average(userRows.flatMap((row) => row.sleepHours == null ? [] : [row.sleepHours])).toFixed(1)),
  };
}
