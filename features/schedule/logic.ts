import { dayKey, shiftDay } from '@/features/nutrition/format';
import { mondayOf } from '@/features/stats/logic';
import type { ScheduledDay } from './repository';

export const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
export const WEEKDAY_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'] as const;

export type DayState = 'done' | 'missed' | 'planned' | 'rest' | 'extra' | 'open';

export type WeekDay = {
  key: string;
  weekday: number;
  isToday: boolean;
  scheduled: ScheduledDay | null;
  /** Mindestens eine beendete Einheit an diesem Tag. */
  done: boolean;
  state: DayState;
};

/**
 * Die sieben Tage der laufenden Woche mit Stand:
 * erledigt (Einheit gemacht), verpasst (geplant, vorbei, nichts gemacht), geplant (heute oder später),
 * Ruhetag, Extra (trainiert ohne Plan) oder offen (noch gar keine Woche geplant).
 * Sobald etwas geplant ist, gilt jeder Tag ohne Training als Ruhetag.
 */
export function buildWeek(schedule: ScheduledDay[], doneDays: Set<string>, today: string = dayKey()): WeekDay[] {
  const monday = mondayOf(today);
  return Array.from({ length: 7 }, (_, weekday) => {
    const key = shiftDay(monday, weekday);
    const scheduled = schedule.find((s) => s.weekday === weekday) ?? null;
    const done = doneDays.has(key);
    const training = scheduled?.kind === 'training';
    const state: DayState = done
      ? training ? 'done' : 'extra'
      : training ? (key < today ? 'missed' : 'planned') : schedule.length > 0 ? 'rest' : 'open';
    return { key, weekday, isToday: key === today, scheduled, done, state };
  });
}

export function trainingDays(schedule: ScheduledDay[]): number {
  return schedule.filter((s) => s.kind === 'training').length;
}

/** Wochenziel: so viele Einheiten wie geplant, ohne geplantes Training der Standardwert. */
export function weeklyGoal(schedule: ScheduledDay[], fallback: number): number {
  return trainingDays(schedule) || fallback;
}

/** Der heutige Plan-Tag zum direkten Starten, solange heute noch nicht trainiert wurde. */
export function todaysPlanDay(week: WeekDay[]): { dayId: number; dayName: string } | null {
  const today = week.find((d) => d.isToday);
  const scheduled = today && !today.done ? today.scheduled : null;
  return scheduled?.dayId && scheduled.dayName ? { dayId: scheduled.dayId, dayName: scheduled.dayName } : null;
}
