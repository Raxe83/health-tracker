import type { ExerciseMode, PlanItemTargets } from './types';

/** Kurzform für Listen. Die Pause steht im Bearbeiten-Dialog der Übung. */
export function describeTargets(mode: ExerciseMode, t: PlanItemTargets): string {
  const unit = mode === 'time' ? ' s' : ' Wdh.';
  const weight = mode === 'weight_reps' && t.weight !== null ? ` · ${t.weight} kg` : '';
  return `${t.sets} x ${t.reps}${unit}${weight}`;
}
