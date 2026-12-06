import { describe, expect, it } from "vitest";
import { average, getStepProgress, getWeekStart, summarizeActivities } from "./metrics";
import type { DailyActivity } from "../types";

const row = (source: DailyActivity["source"], steps: number): DailyActivity => ({
  id: String(steps), date: "2026-12-01", steps, source,
  createdAt: "", updatedAt: "",
});

describe("fitness metrics", () => {
  it("calculates an empty and populated average", () => {
    expect(average([])).toBe(0);
    expect(average([2, 4, 6])).toBe(4);
  });

  it("caps progress and protects invalid targets", () => {
    expect(getStepProgress(5000, 10000)).toBe(50);
    expect(getStepProgress(15000, 10000)).toBe(100);
    expect(getStepProgress(100, 0)).toBe(0);
  });

  it("starts the week on Monday", () => {
    expect(getWeekStart(new Date("2026-12-06T12:00:00")).getDay()).toBe(1);
  });

  it("excludes demo data from user summaries", () => {
    const result = summarizeActivities([row("user", 4000), row("synthetic_demo", 9000)]);
    expect(result.steps).toBe(4000);
    expect(result.days).toBe(1);
  });
});
