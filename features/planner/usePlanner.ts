import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';

import { useFocusLoad } from '@/hooks/useFocusLoad';
import { useLeaveModal } from '@/hooks/useLeaveModal';
import { AiError } from '../nutrition/aiMeal';
import { useProfile } from '../profile/ProfileProvider';
import { getApiKey } from '../settings/apiKey';
import { latestMeasurement } from '../stats/repository';
import { listExercises } from '../training/exerciseRepository';
import { createPlanWithDays } from '../training/planRepository';
import type { Exercise } from '../training/types';
import { lastWeights } from '../workout/sessionRepository';
import { candidatesFor, proposePlan, type ExperienceKey, type GoalKey, type PlaceKey, type Proposal } from './aiPlanner';
import { toast } from '@/features/feedback/feedback';

const itemKey = (day: number, exerciseId: number) => `${day}-${exerciseId}`;

/** Eingaben, Vorschlag, Auswahl und Speichern des AI-Trainingsplaners. */
export function usePlanner() {
  const db = useSQLiteContext();
  const leave = useLeaveModal();
  const load = useCallback(() => listExercises(db), [db]);
  const exercises = useFocusLoad<Exercise[]>([], load);

  const { profile } = useProfile();
  // Startwerte aus dem Onboarding, alles bleibt hier änderbar.
  const prefs = profile.training;
  const [experience, setExperience] = useState<ExperienceKey>(prefs?.experience ?? 'beginner');
  /** Von Hand geänderte Gewichte je Vorschlagszeile. */
  const [weights, setWeights] = useState<Map<string, number | null>>(new Map());
  const [goal, setGoal] = useState<GoalKey>(prefs?.goal ?? 'muscle');
  const [place, setPlace] = useState<PlaceKey>(prefs?.place ?? 'gym');
  const [days, setDays] = useState<number | null>(prefs?.daysPerWeek ?? 3);
  const [minutes, setMinutes] = useState<number | null>(45);
  const [wishes, setWishes] = useState(
    prefs && prefs.limitations.length > 0 ? `Rücksicht auf: ${prefs.limitations.join(', ')}` : '',
  );
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [name, setName] = useState('');
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  /** Zählt die erhaltenen Vorschläge, damit die Ansicht jedes Mal neu einblendet. */
  const [generation, setGeneration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setError(null);
    const key = await getApiKey();
    if (!key) {
      setError('Trage zuerst deinen API-Key in den Einstellungen ein.');
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    setGenerating(true);
    try {
      const [bodyWeight, used] = await Promise.all([latestMeasurement(db, 'weight'), lastWeights(db)]);
      const body = {
        gender: profile.gender,
        age: profile.birthYear ? new Date().getFullYear() - profile.birthYear : null,
        heightCm: profile.heightCm,
        weightKg: bodyWeight?.value ?? null,
      };
      const result = await proposePlan(
        { goal, place, days: days ?? 3, minutes: minutes ?? 45, wishes, experience, body },
        exercises,
        key,
        used,
      );
      setWeights(new Map());
      setProposal(result);
      setName(result.name);
      setExcluded(new Set());
      setGeneration((n) => n + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setError(e instanceof AiError ? e.message : 'Der Vorschlag ist fehlgeschlagen.');
    } finally {
      setBusy(false);
      setGenerating(false);
    }
  };

  const toggle = (day: number, exerciseId: number) =>
    setExcluded((current) => {
      const next = new Set(current);
      const k = itemKey(day, exerciseId);
      if (!next.delete(k)) next.add(k);
      return next;
    });
  const isSelected = (day: number, exerciseId: number) => !excluded.has(itemKey(day, exerciseId));

  const weightOf = (day: number, exerciseId: number, suggested: number | null) => {
    const k = itemKey(day, exerciseId);
    return weights.has(k) ? (weights.get(k) ?? null) : suggested;
  };
  const setWeight = (day: number, exerciseId: number, value: number | null) =>
    setWeights((current) => new Map(current).set(itemKey(day, exerciseId), value));

  /** Nur angehakte Übungen, Tage ohne Auswahl fallen weg. */
  const selectedDays = (proposal?.days ?? [])
    .map((d, index) => ({
      name: d.name,
      items: d.items
        .filter((i) => isSelected(index, i.exercise.id))
        .map((i) => ({
          exerciseId: i.exercise.id,
          sets: i.sets,
          reps: i.reps,
          restSec: i.restSec,
          weight: weightOf(index, i.exercise.id, i.weight),
        })),
    }))
    .filter((d) => d.items.length > 0);
  const selectedCount = selectedDays.reduce((sum, d) => sum + d.items.length, 0);

  const save = async () => {
    if (!proposal || selectedCount === 0) return;
    setBusy(true);
    try {
      const id = await createPlanWithDays(
        db,
        { name: name.trim() || proposal.name, isRehab: goal === 'rehab', note: proposal.reason || null },
        selectedDays,
      );
      toast.success('Plan gespeichert');
      leave({ pathname: '/plan/[id]', params: { id: String(id) } });
    } catch {
      setError('Das Speichern ist fehlgeschlagen.');
      setBusy(false);
    }
  };

  return {
    experience, setExperience, weightOf, setWeight,
    goal, setGoal, place, setPlace, days, setDays, minutes, setMinutes, wishes, setWishes,
    candidateCount: candidatesFor(exercises, place, goal).length,
    proposal, name, setName, toggle, isSelected, selectedCount, generate, save, busy, generating, generation, error,
  };
}
