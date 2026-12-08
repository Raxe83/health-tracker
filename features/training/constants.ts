import type { ExerciseCategory, ExerciseMode } from './types';

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  strength: 'Kraft',
  rehab: 'Reha',
  mobility: 'Mobility',
  cardio: 'Cardio',
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ExerciseCategory[];

export const MODE_LABELS: Record<ExerciseMode, string> = {
  weight_reps: 'Gewicht + Wdh.',
  reps: 'Wiederholungen',
  time: 'Zeit',
};

export const MODES = Object.keys(MODE_LABELS) as ExerciseMode[];

export const MUSCLE_GROUPS = [
  'Beine',
  'Gesäß',
  'Rücken',
  'Brust',
  'Schultern',
  'Arme',
  'Rumpf',
  'Ganzkörper',
] as const;

export const DEFAULT_TARGETS: Record<ExerciseMode, { sets: number; reps: number }> = {
  weight_reps: { sets: 3, reps: 10 },
  reps: { sets: 3, reps: 12 },
  time: { sets: 3, reps: 30 },
};

export const DEFAULT_REST_SEC = 90;
