import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { dayKey, shiftDay } from '@/features/nutrition/format';
import { weeklyGoal } from '@/features/schedule/logic';
import { listSchedule } from '@/features/schedule/repository';
import { WEEKLY_TRAINING_GOAL } from '@/features/stats/constants';
import { bucketByWeek, weekStarts } from '@/features/stats/logic';
import { finishedSessions } from '@/features/stats/repository';
import type { MuscleKey } from '@/features/training/muscles';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import {
  heatmap, muscleSets, percentChange, personalRecords, weekGoals, weekStreak,
  type HeatCell, type PersonalRecord, type WeekGoal,
} from './logic';
import { sessionsWithoutSets, trainedMuscles, weightedSets } from './repository';

export const HEAT_WEEKS = 12;
export const GOAL_WEEKS = 8;
const RECORD_DAYS = 60;
const RECORD_LIMIT = 5;

export type ProgressData = {
  loaded: boolean;
  goal: number;
  goalWeeks: WeekGoal[];
  thisWeek: WeekGoal | null;
  streak: number;
  totalSessions: number;
  heat: HeatCell[][];
  primary: Map<MuscleKey, number>;
  secondary: Map<MuscleKey, number>;
  /** Einheiten der letzten 7 Tage ohne abgehakten Satz, sie fehlen in den Muskeln. */
  uncounted: number;
  records: PersonalRecord[];
  volumeChange: number | null;
};

const EMPTY: ProgressData = {
  loaded: false, goal: WEEKLY_TRAINING_GOAL, goalWeeks: [], thisWeek: null, streak: 0, totalSessions: 0,
  heat: [], primary: new Map(), secondary: new Map(), uncounted: 0, records: [], volumeChange: null,
};

/** Alles für die Fortschritts-Grafiken, berechnet aus den gespeicherten Einheiten, Sätzen und dem Wochenplan. */
export function useProgress(): ProgressData {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<ProgressData> => {
    const today = dayKey();
    const weeks = weekStarts(HEAT_WEEKS, today);
    const weekAgo = new Date(`${shiftDay(today, -6)}T00:00:00`).toISOString();
    const [schedule, sessions, muscles, sets, uncounted] = await Promise.all([
      listSchedule(db),
      finishedSessions(db, weeks[0]),
      trainedMuscles(db, weekAgo),
      weightedSets(db),
      sessionsWithoutSets(db, weekAgo),
    ]);
    const goal = weeklyGoal(schedule, WEEKLY_TRAINING_GOAL);
    const days = sessions.map((s) => s.day);
    const goalWeeks = weekGoals(days, weeks, goal);
    const buckets = bucketByWeek(sessions, weeks);
    const current = buckets.at(-1);
    const previous = buckets.at(-2);
    const sinceRecords = shiftDay(today, -RECORD_DAYS);
    const { primary, secondary } = muscleSets(muscles);

    return {
      loaded: true,
      goal,
      goalWeeks: goalWeeks.slice(-GOAL_WEEKS),
      thisWeek: goalWeeks.at(-1) ?? null,
      streak: weekStreak(goalWeeks),
      totalSessions: sessions.length,
      heat: heatmap(days, weeks, today),
      primary,
      secondary,
      uncounted,
      records: personalRecords(sets).filter((r) => r.day >= sinceRecords).slice(0, RECORD_LIMIT),
      volumeChange: current && previous ? percentChange(current.volume, previous.volume) : null,
    };
  }, [db]);
  return useFocusLoad<ProgressData>(EMPTY, load);
}
