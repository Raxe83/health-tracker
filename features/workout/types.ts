import type { ExerciseMode } from '@/features/training/types';

export type WorkoutSession = {
  id: number;
  planId: number | null;
  name: string;
  startedAt: string;
  endedAt: string | null;
  feeling: number | null;
  note: string | null;
};

export type WorkoutSet = {
  id: number;
  sessionId: number;
  planExerciseId: number | null;
  exerciseId: number;
  exerciseName: string;
  mode: ExerciseMode;
  itemOrder: number;
  setIndex: number;
  targetReps: number;
  targetWeight: number | null;
  reps: number;
  weight: number | null;
  rpe: number | null;
  pain: number;
  done: boolean;
  restSec: number;
  /** Übersprungen, z. B. wegen Schmerz. Dann bleibt der Satz unerledigt, wird aber vermerkt. */
  skipped: boolean;
  skipReason: string | null;
};

export type SetPatch = Partial<Pick<WorkoutSet, 'reps' | 'weight' | 'rpe' | 'pain' | 'done'>>;

export type WorkoutDetail = { session: WorkoutSession; sets: WorkoutSet[] };

export type ExerciseGroup = {
  exerciseId: number;
  planExerciseId: number | null;
  name: string;
  mode: ExerciseMode;
  sets: WorkoutSet[];
};

export type PreviousPerformance = {
  sets: { reps: number; weight: number | null }[];
  bestWeight: number | null;
};
