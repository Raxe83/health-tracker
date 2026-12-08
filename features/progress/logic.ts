import { shiftDay } from '@/features/nutrition/format';
import { mondayOf } from '@/features/stats/logic';
import { parseMuscles, type MuscleKey } from '@/features/training/muscles';

export type WeekGoal = { week: string; done: number; goal: number; met: boolean };

/** Je Woche erledigte Einheiten gegen das Wochenziel. Einheiten über dem Ziel zählen für die Anzeige, nicht für "erfüllt". */
export function weekGoals(sessionDays: string[], weeks: string[], goal: number): WeekGoal[] {
  const counts = new Map<string, number>(weeks.map((w) => [w, 0]));
  for (const day of sessionDays) {
    const week = mondayOf(day);
    if (counts.has(week)) counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  return weeks.map((week) => {
    const done = counts.get(week) ?? 0;
    return { week, done, goal, met: done >= goal };
  });
}

/**
 * Wochen in Folge mit erfülltem Ziel. Die laufende Woche zählt mit, sobald sie erfüllt ist,
 * sonst wird sie übersprungen, damit die Serie mitten in der Woche nicht auf null fällt.
 */
export function weekStreak(history: WeekGoal[]): number {
  let index = history.length - 1;
  if (index >= 0 && !history[index].met) index -= 1;
  let count = 0;
  while (index >= 0 && history[index].met) {
    count += 1;
    index -= 1;
  }
  return count;
}

export type HeatCell = { key: string; count: number; future: boolean };

/** Kalender der letzten Wochen: Zeilen sind Wochen (älteste zuerst), Spalten Montag bis Sonntag. */
export function heatmap(sessionDays: string[], weeks: string[], today: string): HeatCell[][] {
  const counts = new Map<string, number>();
  for (const day of sessionDays) counts.set(day, (counts.get(day) ?? 0) + 1);
  return weeks.map((week) =>
    Array.from({ length: 7 }, (_, i) => {
      const key = shiftDay(week, i);
      return { key, count: counts.get(key) ?? 0, future: key > today };
    }),
  );
}

export type MuscleRow = { primary_muscles: string; secondary_muscles: string; sets: number };

/** Erledigte Sätze je Muskel. Hauptmuskeln zählen voll, Hilfsmuskeln werden separat geführt. */
export function muscleSets(rows: MuscleRow[]): { primary: Map<MuscleKey, number>; secondary: Map<MuscleKey, number> } {
  const primary = new Map<MuscleKey, number>();
  const secondary = new Map<MuscleKey, number>();
  for (const row of rows) {
    for (const key of parseMuscles(row.primary_muscles)) primary.set(key, (primary.get(key) ?? 0) + row.sets);
    for (const key of parseMuscles(row.secondary_muscles)) secondary.set(key, (secondary.get(key) ?? 0) + row.sets);
  }
  return { primary, secondary };
}

export type SetRecordRow = { started_at: string; exercise_id: number; exercise_name: string; weight: number };
export type PersonalRecord = { exerciseId: number; name: string; weight: number; previous: number; day: string };

/**
 * Neue Bestwerte: Eine Einheit ist ein Rekord, wenn ihr schwerstes Gewicht über allem liegt, was vorher
 * für diese Übung erreicht wurde. Die erste Einheit einer Übung zählt nicht, sie hat keinen Vergleich.
 * Rückgabe: neueste zuerst.
 */
export function personalRecords(rows: SetRecordRow[]): PersonalRecord[] {
  const bestPerSession = new Map<string, { exerciseId: number; name: string; weight: number; startedAt: string }>();
  for (const r of rows) {
    const key = `${r.exercise_id}|${r.started_at}`;
    const entry = bestPerSession.get(key);
    if (!entry || r.weight > entry.weight) {
      bestPerSession.set(key, { exerciseId: r.exercise_id, name: r.exercise_name, weight: r.weight, startedAt: r.started_at });
    }
  }
  const sessions = [...bestPerSession.values()].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const best = new Map<number, number>();
  const records: PersonalRecord[] = [];
  for (const s of sessions) {
    const previous = best.get(s.exerciseId);
    if (previous !== undefined && s.weight > previous) {
      records.push({ exerciseId: s.exerciseId, name: s.name, weight: s.weight, previous, day: s.startedAt.slice(0, 10) });
    }
    if (previous === undefined || s.weight > previous) best.set(s.exerciseId, s.weight);
  }
  return records.reverse();
}

/** Veränderung in Prozent, null ohne Vergleichswert. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
