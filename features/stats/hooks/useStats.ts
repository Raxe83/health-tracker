import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import type { LinePoint } from '@/components/charts/LineChart';
import { dayKey, shiftDay } from '@/features/nutrition/format';
import { dailyMax } from '@/features/symptoms/repository';
import type { DailyMax } from '@/features/symptoms/types';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import { lastDays } from '@/utils/date';
import { BODY_DAYS, PAIN_DAYS, VOLUME_WEEKS } from '../constants';
import { bucketByWeek, painVsTraining, weekStarts } from '../logic';
import {
  exerciseProgress,
  exercisesWithHistory,
  finishedSessions,
  latestMeasurement,
  listMeasurements,
} from '../repository';
import type { BodyKind, ExerciseOption, Measurement, PainVsTraining, WeekBucket } from '../types';

export const shortDate = (key: string) => `${key.slice(8, 10)}.${key.slice(5, 7)}.`;

type BodySeries = { points: LinePoint[]; entries: Measurement[]; latest: Measurement | null };

/** `refresh` erzwingt ein Neuladen, z. B. nach dem Löschen einer Messung. */
export function useBodySeries(kind: BodyKind, refresh = 0): BodySeries {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<BodySeries> => {
    void refresh;
    const [entries, latest] = await Promise.all([listMeasurements(db, kind, BODY_DAYS), latestMeasurement(db, kind)]);
    return { points: entries.map((e) => ({ label: shortDate(e.day), value: e.value })), entries, latest };
  }, [db, kind, refresh]);
  return useFocusLoad<BodySeries>({ points: [], entries: [], latest: null }, load);
}

export function useWeeklyBuckets(): WeekBucket[] {
  const db = useSQLiteContext();
  const load = useCallback(async () => {
    const weeks = weekStarts(VOLUME_WEEKS);
    return bucketByWeek(await finishedSessions(db, weeks[0]), weeks);
  }, [db]);
  return useFocusLoad<WeekBucket[]>([], load);
}

export function useExerciseOptions(): ExerciseOption[] {
  const db = useSQLiteContext();
  const load = useCallback(() => exercisesWithHistory(db), [db]);
  return useFocusLoad<ExerciseOption[]>([], load);
}

type ExerciseSeries = { points: LinePoint[]; unit: string };

export function useExerciseSeries(exerciseId: number | null): ExerciseSeries {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<ExerciseSeries> => {
    if (exerciseId === null) return { points: [], unit: 'kg' };
    const { points, unit } = await exerciseProgress(db, exerciseId);
    return { points: points.map((p) => ({ label: shortDate(p.day), value: p.value })), unit };
  }, [db, exerciseId]);
  return useFocusLoad<ExerciseSeries>({ points: [], unit: 'kg' }, load);
}

type PainChart = { daily: DailyMax[]; workoutDays: string[]; insight: PainVsTraining };
const EMPTY_PAIN: PainChart = {
  daily: [],
  workoutDays: [],
  insight: { afterAvg: null, otherAvg: null, afterCount: 0, otherCount: 0 },
};

/** Schmerzverlauf der letzten Tage zusammen mit den Trainingstagen. */
export function usePainChart(typeId: number | undefined): PainChart {
  const db = useSQLiteContext();
  const load = useCallback(async (): Promise<PainChart> => {
    const days = lastDays(PAIN_DAYS);
    const [daily, sessions] = await Promise.all([
      dailyMax(db, typeId, days),
      finishedSessions(db, shiftDay(dayKey(), -PAIN_DAYS - 1)),
    ]);
    const workoutDays = [...new Set(sessions.map((s) => s.day))];
    return { daily, workoutDays, insight: painVsTraining(daily, new Set(workoutDays)) };
  }, [db, typeId]);
  return useFocusLoad<PainChart>(EMPTY_PAIN, load);
}
