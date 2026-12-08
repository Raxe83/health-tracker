import type { ExerciseMode } from '@/features/training/types';
import type { ExerciseGroup, PreviousPerformance, WorkoutSet } from './types';

export type AmpelLevel = 'good' | 'same' | 'bad' | 'neutral';

export type PlanSuggestion = {
  sets: number;
  reps: number;
  weight: number | null;
  reason: string;
};

export type ExerciseEvaluation = {
  group: ExerciseGroup;
  doneCount: number;
  level: AmpelLevel;
  headline: string;
  detail: string;
  isRecord: boolean;
  suggestion: PlanSuggestion | null;
};

const WEIGHT_STEP = 2.5;
const RPE_LIMIT = 8;

const roundToStep = (value: number) => Math.round(value / WEIGHT_STEP) * WEIGHT_STEP;

export function groupSets(sets: WorkoutSet[]): ExerciseGroup[] {
  const groups = new Map<number, ExerciseGroup>();
  for (const set of sets) {
    const key = set.itemOrder;
    const group = groups.get(key) ?? {
      exerciseId: set.exerciseId,
      planExerciseId: set.planExerciseId,
      name: set.exerciseName,
      mode: set.mode,
      sets: [],
    };
    group.sets.push(set);
    groups.set(key, group);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g);
}

/** Trainingsvolumen: Gewicht x Wdh. bei Kraft, Wiederholungen oder Sekunden sonst. */
export function volumeOf(mode: ExerciseMode, sets: { reps: number; weight: number | null }[]): number {
  return sets.reduce((sum, s) => sum + (mode === 'weight_reps' ? s.reps * (s.weight ?? 1) : s.reps), 0);
}

function suggest(group: ExerciseGroup, done: WorkoutSet[], maxPain: number, threshold: number): PlanSuggestion | null {
  const first = group.sets[0];
  // Übersprungene Sätze zählen nicht als geplant.
  const planned = group.sets.filter((s) => !s.skipped).length;
  const best = [...done].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0) || b.reps - a.reps)[0];

  if (maxPain >= threshold) {
    if (group.mode !== 'weight_reps' || best.weight === null) return null;
    return {
      sets: planned || done.length,
      reps: best.reps,
      weight: Math.max(0, roundToStep(best.weight * 0.9)),
      reason: 'Schmerz: Gewicht um etwa 10 % senken',
    };
  }

  const beatWeight = group.mode === 'weight_reps' && best.weight !== null && best.weight > (first.targetWeight ?? 0);
  if (beatWeight || best.reps > first.targetReps) {
    return { sets: done.length, reps: best.reps, weight: best.weight, reason: 'Mehr geschafft als geplant' };
  }

  const allHit =
    done.length === planned &&
    done.every((s) => s.reps >= s.targetReps && (s.rpe === null || s.rpe <= RPE_LIMIT));
  if (!allHit) return null;

  if (group.mode === 'weight_reps' && first.targetWeight !== null) {
    return { sets: planned, reps: first.targetReps, weight: first.targetWeight + WEIGHT_STEP, reason: 'Alles geschafft: Gewicht erhöhen' };
  }
  const bump = group.mode === 'time' ? 5 : 1;
  return {
    sets: planned,
    reps: first.targetReps + bump,
    weight: first.targetWeight,
    reason: group.mode === 'time' ? 'Alles geschafft: 5 Sekunden mehr' : 'Alles geschafft: eine Wiederholung mehr',
  };
}

export function evaluateExercise(
  group: ExerciseGroup,
  previous: PreviousPerformance | null,
  painThreshold: number,
): ExerciseEvaluation {
  const done = group.sets.filter((s) => s.done);
  const base = { group, doneCount: done.length, isRecord: false, suggestion: null as PlanSuggestion | null };

  const skippedSets = group.sets.filter((s) => s.skipped);
  if (done.length === 0 && skippedSets.length > 0) {
    const reason = skippedSets[0].skipReason ?? 'Kein Grund angegeben';
    const pain = Math.max(...skippedSets.map((s) => s.pain));
    const painInfo = pain > 0 ? ` Schmerz ${pain} von 10.` : '';
    return { ...base, level: 'neutral', headline: 'Übersprungen', detail: `${reason}.${painInfo}` };
  }
  if (done.length === 0) {
    return { ...base, level: 'neutral', headline: 'Nicht trainiert', detail: 'Kein Satz abgehakt.' };
  }

  const maxPain = Math.max(...done.map((s) => s.pain));
  const volume = volumeOf(group.mode, done);
  const prevVolume = previous ? volumeOf(group.mode, previous.sets) : null;
  const bestWeight = Math.max(...done.map((s) => s.weight ?? 0));
  const isRecord =
    group.mode === 'weight_reps' && previous?.bestWeight != null && bestWeight > previous.bestWeight;
  // Bei übersprungenen Sätzen gibt es keinen Plan-Vorschlag, sonst würde der Plan verkürzt.
  const suggestion = skippedSets.length > 0 ? null : suggest(group, done, maxPain, painThreshold);
  const plannedCount = group.sets.filter((s) => !s.skipped).length;
  const skippedInfo = skippedSets.length > 0 ? `, Rest übersprungen (${skippedSets[0].skipReason ?? 'ohne Grund'})` : '';
  const setsInfo = `${done.length} von ${plannedCount} Sätzen${skippedInfo}`;

  if (maxPain >= painThreshold) {
    return { ...base, isRecord, suggestion, level: 'bad', headline: 'Schmerz aufgetreten', detail: `${setsInfo}. Schmerz ${maxPain} von 10. Belastung anpassen, bei Bedarf Physio fragen.` };
  }
  if (prevVolume === null) {
    return { ...base, isRecord, suggestion, level: 'neutral', headline: 'Erstes Mal erfasst', detail: `${setsInfo}. Noch kein Vergleich vorhanden.` };
  }
  if (volume > prevVolume * 1.02) {
    return { ...base, isRecord, suggestion, level: 'good', headline: 'Gesteigert', detail: `${setsInfo}. Mehr Volumen als beim letzten Mal.` };
  }
  if (volume >= prevVolume * 0.98) {
    return { ...base, isRecord, suggestion, level: 'same', headline: 'Gleich geblieben', detail: `${setsInfo}. Etwa wie beim letzten Mal.` };
  }
  return { ...base, isRecord, suggestion, level: 'bad', headline: 'Weniger als zuletzt', detail: `${setsInfo}. Weniger Volumen als beim letzten Mal.` };
}
