import type { ExerciseMode } from '@/features/training/types';
import type { PreviousPerformance } from './types';

export function formatPrevious(mode: ExerciseMode, previous: PreviousPerformance): string {
  const parts = previous.sets.map((s) => {
    const reps = mode === 'time' ? `${s.reps} s` : `${s.reps}`;
    return s.weight !== null && mode === 'weight_reps' ? `${reps} @ ${s.weight} kg` : reps;
  });
  return `Letztes Mal: ${parts.join(', ')}`;
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function durationMinutes(startIso: string, endIso: string | null): number | null {
  if (!endIso) return null;
  return Math.max(1, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000));
}
