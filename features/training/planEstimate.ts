import type { ExerciseMode } from './types';

/** Rohschätzung der Trainingszeit. */
const TRANSITION_SEC_PER_EXERCISE = 25;
const SEC_PER_REP_WEIGHT = 3;
const SEC_PER_REP_BODYWEIGHT = 2;

type ItemLike = { mode: ExerciseMode; sets: number; reps: number; restSec: number };

/** Dauer eines Satzes plus Pause in Sekunden. Bei Zeitübungen zählen die Sekunden direkt als Arbeit. */
export function estimateItemSeconds(item: ItemLike): number {
  const work = item.mode === 'time'
    ? item.reps
    : item.reps * (item.mode === 'weight_reps' ? SEC_PER_REP_WEIGHT : SEC_PER_REP_BODYWEIGHT);
  return item.sets * (work + item.restSec);
}

/** Geschätzte Dauer eines Trainingstages inklusive kurzer Umbauzeit zwischen Übungen. */
export function estimateDaySeconds(items: ItemLike[]): number {
  if (items.length === 0) return 0;
  const total = items.reduce((sum, i) => sum + estimateItemSeconds(i), 0);
  return total + items.length * TRANSITION_SEC_PER_EXERCISE;
}

/** Zeit menschlich formatiert: in 5-Minuten-Schritten gerundet, mindestens 5 Minuten bei Inhalt. */
export function formatMinutes(seconds: number): string {
  if (seconds <= 0) return '–';
  const minutes = Math.max(5, Math.round(seconds / 300) * 5);
  return `${minutes} Min.`;
}
