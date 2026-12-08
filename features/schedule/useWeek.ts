import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { dayKey } from '@/features/nutrition/format';
import { WEEKLY_TRAINING_GOAL } from '@/features/stats/constants';
import { mondayOf } from '@/features/stats/logic';
import { finishedSessions } from '@/features/stats/repository';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import { buildWeek, weeklyGoal, type WeekDay } from './logic';
import { listSchedule, type ScheduledDay } from './repository';

export type WeekData = { week: WeekDay[]; schedule: ScheduledDay[]; goal: number; doneCount: number };

const EMPTY: WeekData = { week: [], schedule: [], goal: WEEKLY_TRAINING_GOAL, doneCount: 0 };

/** Die laufende Woche mit Plan und Stand je Tag. Lädt bei jedem Fokus neu. */
export function useWeek(): WeekData {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<WeekData> => {
    const today = dayKey();
    const [schedule, sessions] = await Promise.all([listSchedule(db), finishedSessions(db, mondayOf(today))]);
    const week = buildWeek(schedule, new Set(sessions.map((s) => s.day)), today);
    return {
      week,
      schedule,
      goal: weeklyGoal(schedule, WEEKLY_TRAINING_GOAL),
      doneCount: sessions.length,
    };
  }, [db]);
  return useFocusLoad<WeekData>(EMPTY, load);
}
