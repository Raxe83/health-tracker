import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';

import { dayKey } from '@/features/nutrition/format';
import { calculateGoal } from '@/features/nutrition/calc';
import { saveGoal, saveProfile as saveNutritionProfile } from '@/features/nutrition/goalRepository';
import type { GoalKind, Macros } from '@/features/nutrition/types';
import type { GoalKey, PlaceKey } from '@/features/planner/aiPlanner';
import { useProfile } from '@/features/profile/ProfileProvider';
import type { Gender } from '@/features/profile/profileRepository';
import { ensurePermission, syncNotifications } from '@/features/reminders/notifications';
import { saveReminder } from '@/features/reminders/repository';
import { clearSchedule, setScheduled } from '@/features/schedule/repository';
import { addMeasurement } from '@/features/stats/repository';
import { createType, listTypes } from '@/features/symptoms/repository';
import { useOnboarding } from './OnboardingProvider';
import { JOINTS, REMINDER_SUGGESTIONS, type ReminderKey } from './options';

export type Draft = {
  name: string;
  gender: Gender | null;
  birthYear: number | null;
  heightCm: number | null;
  weightKg: number | null;
  nutritionGoal: GoalKind;
  activity: number;
  trainingGoal: GoalKey;
  place: PlaceKey;
  /** 0 = Montag bis 6 = Sonntag. */
  trainingDays: number[];
  symptoms: string[];
  reminders: ReminderKey[];
};

const INITIAL: Draft = {
  name: '',
  gender: null,
  birthYear: null,
  heightCm: null,
  weightKg: null,
  nutritionGoal: 'maintain',
  activity: 1.375,
  trainingGoal: 'muscle',
  place: 'gym',
  trainingDays: [],
  symptoms: [],
  reminders: [],
};

const THIS_YEAR = new Date().getFullYear();

/** Fehlende oder unplausible Angaben im Schritt "Über dich", null wenn alles passt. */
export function bodyProblem(d: Draft): string | null {
  if (!d.gender) return 'Wähle dein Geschlecht, es bestimmt Körperansicht und Kalorienbedarf.';
  if (!d.birthYear || d.birthYear < THIS_YEAR - 100 || d.birthYear > THIS_YEAR - 12) return 'Trag dein Geburtsjahr ein.';
  if (!d.heightCm || d.heightCm < 120 || d.heightCm > 230) return 'Trag deine Größe in cm ein.';
  if (!d.weightKg || d.weightKg < 30 || d.weightKg > 250) return 'Trag dein Gewicht in kg ein.';
  return null;
}

/** Tagesziel aus den bisherigen Angaben, solange sie vollständig sind. */
export function previewGoal(d: Draft): Macros | null {
  if (bodyProblem(d)) return null;
  return calculateGoal({
    weightKg: d.weightKg!,
    heightCm: d.heightCm!,
    age: THIS_YEAR - d.birthYear!,
    sex: d.gender === 'female' ? 'f' : 'm',
    activity: d.activity,
    goal: d.nutritionGoal,
  });
}

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

/** Alle Angaben des Onboardings und das Anlegen des Setups am Ende. */
export function useOnboardingForm() {
  const db = useSQLiteContext();
  const { profile, update } = useProfile();
  const { complete } = useOnboarding();
  const [draft, setDraft] = useState<Draft>(INITIAL);
  const [saving, setSaving] = useState(false);

  const patch = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));
  const toggleIn = <K extends 'trainingDays' | 'symptoms' | 'reminders'>(key: K, value: Draft[K][number]) =>
    setDraft((d) => ({ ...d, [key]: toggle(d[key] as Draft[K][number][], value) }));

  const goal = useMemo(() => previewGoal(draft), [draft]);

  /** Legt Profil, Ziele, Wochenplan, Symptome und Erinnerungen an und schließt die Einrichtung ab. */
  const finish = async () => {
    const d = draft;
    if (bodyProblem(d) || !goal) return;
    setSaving(true);
    try {
      await update({
        ...profile,
        name: d.name.trim() || null,
        gender: d.gender!,
        birthYear: d.birthYear,
        heightCm: d.heightCm,
        training: {
          goal: d.trainingGoal,
          experience: 'beginner',
          place: d.place,
          daysPerWeek: Math.max(1, d.trainingDays.length || 3),
          // Worauf Rücksicht genommen wird, ergibt sich aus den beobachteten Symptomen.
          limitations: d.symptoms,
        },
      });
      await addMeasurement(db, 'weight', d.weightKg!, dayKey());
      await saveNutritionProfile(db, {
        weightKg: d.weightKg!,
        heightCm: d.heightCm!,
        age: THIS_YEAR - d.birthYear!,
        sex: d.gender === 'female' ? 'f' : 'm',
        activity: d.activity,
        goal: d.nutritionGoal,
      });
      await saveGoal(db, goal);

      // Wochenplan: gewählte Tage sind Training ohne festen Plan, der Rest Ruhetage.
      if (d.trainingDays.length > 0) {
        await clearSchedule(db);
        for (let weekday = 0; weekday < 7; weekday++) {
          await setScheduled(
            db,
            weekday,
            d.trainingDays.includes(weekday) ? { kind: 'training', dayId: null } : { kind: 'rest' },
          );
        }
      }

      const existing = new Set((await listTypes(db)).map((t) => t.name.toLowerCase()));
      for (const name of d.symptoms) {
        if (!existing.has(name.toLowerCase())) await createType(db, name, JOINTS.includes(name));
      }

      const today = dayKey();
      for (const key of d.reminders) {
        const s = REMINDER_SUGGESTIONS.find((r) => r.key === key);
        if (!s || (key === 'training' && d.trainingDays.length === 0)) continue;
        const weekdays = key === 'training' ? [...d.trainingDays].sort((a, b) => a - b) : s.weekdays;
        await saveReminder(db, {
          title: s.title,
          note: s.note,
          hour: s.hour,
          minute: s.minute,
          repeat: weekdays ? 'weekdays' : 'interval',
          intervalDays: 1,
          weekdays: weekdays ?? [],
          startDay: today,
          isActive: true,
        });
      }
      if (d.reminders.length > 0) {
        await ensurePermission(true);
        await syncNotifications(db);
      }

      await complete();
    } finally {
      setSaving(false);
    }
  };

  return { draft, patch, toggleIn, goal, finish, saving };
}
