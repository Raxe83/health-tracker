import { dayKey, shiftDay } from '@/features/nutrition/format';
import type { DailyMax } from '@/features/symptoms/types';
import type { PainVsTraining, WeekBucket } from './types';

/** Montag der Woche, in der der Tag liegt. */
export function mondayOf(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const offset = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return shiftDay(key, -offset);
}

/** Wochenanfänge (Montage) der letzten n Wochen, älteste zuerst, aktuelle Woche zuletzt. */
export function weekStarts(n: number, today: string = dayKey()): string[] {
  const current = mondayOf(today);
  return Array.from({ length: n }, (_, i) => shiftDay(current, -7 * (n - 1 - i)));
}

export function bucketByWeek(items: { day: string; volume: number }[], weeks: string[]): WeekBucket[] {
  const buckets = new Map<string, WeekBucket>(weeks.map((week) => [week, { week, sessions: 0, volume: 0 }]));
  for (const item of items) {
    const bucket = buckets.get(mondayOf(item.day));
    if (!bucket) continue;
    bucket.sessions += 1;
    bucket.volume += item.volume;
  }
  return weeks.map((w) => buckets.get(w) as WeekBucket);
}

/**
 * Serie aktiver Tage bis heute. Ist heute noch nichts eingetragen, zählt die Serie bis gestern,
 * damit sie nicht schon morgens auf null fällt.
 */
export function currentStreak(active: Set<string>, today: string = dayKey()): number {
  let cursor = active.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (active.has(cursor)) {
    count += 1;
    cursor = shiftDay(cursor, -1);
  }
  return count;
}

const average = (values: number[]): number | null =>
  values.length === 0 ? null : Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;

/**
 * Vergleicht den höchsten Schmerzwert an Tagen nach einem Trainingstag mit allen anderen Tagen.
 * Tage ohne Eintrag zählen nicht mit. Es ist ein Hinweis, kein Beweis für Ursache und Wirkung.
 */
export function painVsTraining(daily: DailyMax[], workoutDays: Set<string>): PainVsTraining {
  const after: number[] = [];
  const other: number[] = [];
  for (const { key, max } of daily) {
    if (max === null) continue;
    (workoutDays.has(shiftDay(key, -1)) ? after : other).push(max);
  }
  return { afterAvg: average(after), otherAvg: average(other), afterCount: after.length, otherCount: other.length };
}
