export type RecordSource = "user" | "synthetic_demo" | "research_sample";

export interface DailyActivity {
  id: string;
  date: string;
  steps: number;
  calories?: number;
  sleepHours?: number;
  weightKg?: number;
  source: RecordSource;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Workout {
  id: string;
  date: string;
  title: string;
  category: "cardio" | "strength" | "walking" | "other";
  durationMinutes: number;
  calories?: number;
  notes?: string;
  source: RecordSource;
  createdAt: string;
  updatedAt: string;
}

export interface DailyGoal {
  id: string;
  date: string;
  stepsTarget: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: "app";
  language: "ar" | "en";
  cloudOwnerId?: string;
  updatedAt: string;
}
