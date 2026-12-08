import type { MuscleKey } from './muscles';
import type { Exercise, PlanItem } from './types';

export type MuscleExercise = { exercise: Exercise; sets: number; reps: number };
export type MuscleEntry = { muscle: MuscleKey; sets: number; exercises: MuscleExercise[] };
export type MuscleBreakdown = { primary: MuscleEntry[]; secondary: MuscleEntry[]; unassigned: MuscleExercise[] };

/** Fasst gleiche Übungen (z. B. an mehreren Tagen) zusammen und summiert die Sätze. */
function merge(items: PlanItem[], exercises: Map<number, Exercise>): MuscleExercise[] {
  const byId = new Map<number, MuscleExercise>();
  for (const item of items) {
    const exercise = exercises.get(item.exerciseId);
    if (!exercise) continue;
    const entry = byId.get(exercise.id);
    if (entry) entry.sets += item.sets;
    else byId.set(exercise.id, { exercise, sets: item.sets, reps: item.reps });
  }
  return [...byId.values()];
}

function groupBy(list: MuscleExercise[], musclesOf: (e: Exercise) => MuscleKey[]): MuscleEntry[] {
  const groups = new Map<MuscleKey, MuscleEntry>();
  for (const row of list) {
    for (const muscle of musclesOf(row.exercise)) {
      const group = groups.get(muscle) ?? { muscle, sets: 0, exercises: [] };
      group.sets += row.sets;
      group.exercises.push(row);
      groups.set(muscle, group);
    }
  }
  return [...groups.values()].sort((a, b) => b.sets - a.sets);
}

/** Sätze und Übungen je Muskel, getrennt nach Haupt- und Hilfsmuskeln, die meistbelasteten zuerst. */
export function muscleBreakdown(items: PlanItem[], exercises: Map<number, Exercise>): MuscleBreakdown {
  const list = merge(items, exercises);
  return {
    primary: groupBy(list, (e) => e.primaryMuscles),
    secondary: groupBy(list, (e) => e.secondaryMuscles),
    unassigned: list.filter((r) => r.exercise.primaryMuscles.length === 0 && r.exercise.secondaryMuscles.length === 0),
  };
}
