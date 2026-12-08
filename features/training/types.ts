import type { MuscleKey } from './muscles';

export type ExerciseCategory = 'strength' | 'rehab' | 'mobility' | 'cardio';
export type ExerciseMode = 'weight_reps' | 'reps' | 'time';

export type Exercise = {
  id: number;
  name: string;
  muscleGroup: string;
  category: ExerciseCategory;
  mode: ExerciseMode;
  note: string | null;
  isCustom: boolean;
  equipment: string;
  primaryMuscles: MuscleKey[];
  secondaryMuscles: MuscleKey[];
  /** Ausführungsschritte, bei importierten Übungen aus dem Katalog. */
  instructions: string[];
  /** Bildpfade relativ zur Katalog-Adresse, siehe catalogImage. */
  images: string[];
  /** Link zum Video oder Beitrag, z. B. Instagram. */
  link: string | null;
};

export type ExerciseInput = Omit<Exercise, 'id' | 'isCustom' | 'muscleGroup' | 'images'>;

export type Plan = {
  id: number;
  name: string;
  isRehab: boolean;
  note: string | null;
};

export type PlanSummary = Plan & {
  dayCount: number;
  exerciseCount: number;
  /** Alle Muskeln, die irgendeine Übung des Plans anspricht. */
  primaryMuscles: MuscleKey[];
  secondaryMuscles: MuscleKey[];
};

export type PlanItem = {
  id: number;
  dayId: number;
  exerciseId: number;
  exerciseName: string;
  mode: ExerciseMode;
  sortOrder: number;
  sets: number;
  /** Wiederholungen, bei Zeitübungen Sekunden. */
  reps: number;
  weight: number | null;
  restSec: number;
};

export type PlanItemTargets = Pick<PlanItem, 'sets' | 'reps' | 'weight' | 'restSec'>;

export type PlanDay = {
  id: number;
  planId: number;
  name: string;
  sortOrder: number;
  items: PlanItem[];
};

export type PlanTree = { plan: Plan; days: PlanDay[] };
