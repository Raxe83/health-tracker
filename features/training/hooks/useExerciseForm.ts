import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getApiKey } from '@/features/settings/apiKey';
import { AiError } from '@/features/nutrition/aiMeal';
import { pickPhotos } from '@/features/nutrition/pickPhotos';
import { readExerciseFromPhotos, type ExerciseSuggestion } from '../aiExercise';
import { archiveExercise, createExercise, getExercise, updateExercise } from '../exerciseRepository';
import type { MuscleKey } from '../muscles';
import type { ExerciseCategory, ExerciseMode } from '../types';
import { toast } from '@/features/feedback/feedback';

/** Ergänzt fehlendes https:// und lehnt Eingaben ab, die keine Webadresse sind. Leer ergibt null. */
export function normalizeLink(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  return /^https?:\/\/[^\s/]+\.[^\s/]{2,}/i.test(url) ? url : null;
}

export function useExerciseForm(id?: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState('Körpergewicht');
  const [primary, setPrimary] = useState<MuscleKey[]>([]);
  const [secondary, setSecondary] = useState<MuscleKey[]>([]);
  const [category, setCategory] = useState<ExerciseCategory>('strength');
  const [mode, setMode] = useState<ExerciseMode>('weight_reps');
  const [note, setNote] = useState('');
  const [steps, setSteps] = useState<string[]>([]);
  const [link, setLink] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  /** Zählt erfolgreiche Einlese-Vorgänge, damit die ausgefüllten Karten jedes Mal neu einblenden. */
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getExercise(db, id).then((e) => {
      if (!e || !active) return;
      setName(e.name);
      setEquipment(e.equipment);
      setPrimary(e.primaryMuscles);
      setSecondary(e.secondaryMuscles);
      setCategory(e.category);
      setMode(e.mode);
      setNote(e.note ?? '');
      setSteps(e.instructions);
      setLink(e.link ?? '');
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const canSave = name.trim().length > 0 && (link.trim() === '' || normalizeLink(link) !== null);

  const save = async () => {
    if (!canSave) return;
    const input = {
      name: name.trim(), category, mode, note: note.trim() || null,
      equipment, primaryMuscles: primary, secondaryMuscles: secondary,
      instructions: steps.map((s) => s.trim()).filter(Boolean),
      link: normalizeLink(link),
    };
    if (id) await updateExercise(db, id, input);
    else await createExercise(db, input);
    toast.success('Übung gespeichert');
    router.back();
  };

  const setStep = (index: number, text: string) => setSteps((c) => c.map((t, i) => (i === index ? text : t)));
  const addStep = () => setSteps((c) => [...c, '']);
  const removeStep = (index: number) => setSteps((c) => c.filter((_, i) => i !== index));

  const applySuggestion = (found: ExerciseSuggestion) => {
    setName(found.name);
    setCategory(found.category);
    setMode(found.mode);
    setEquipment(found.equipment);
    setPrimary(found.primary);
    setSecondary(found.secondary);
    setSteps(found.steps);
    if (found.note) setNote(found.note);
    if (found.link) setLink(found.link);
  };

  /** Übung aus Screenshots einlesen und das Formular damit füllen. Der Link bleibt, wenn der Screenshot keinen zeigt. */
  const importFromPhoto = async (source: 'camera' | 'library') => {
    setAiError(null);
    const key = await getApiKey();
    if (!key) {
      setAiError('Trage zuerst deinen API-Key in den Einstellungen ein.');
      return;
    }
    const picked = await pickPhotos(source);
    if (!picked) return;
    if ('error' in picked) {
      setAiError(picked.error);
      return;
    }
    setAiBusy(true);
    try {
      const found = await readExerciseFromPhotos(picked.photos, key);
      if (!found) {
        setAiError('Auf dem Screenshot wurde keine Übung erkannt. Versuche einen Ausschnitt mit dem Beschreibungstext.');
        return;
      }
      applySuggestion(found);
      setGeneration((n) => n + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setAiError(e instanceof AiError ? e.message : 'Das Einlesen ist fehlgeschlagen.');
    } finally {
      setAiBusy(false);
    }
  };

  const archive = async () => {
    if (!id) return;
    await archiveExercise(db, id);
    toast.deleted('Übung archiviert');
    router.back();
  };

  // Ein Muskel ist entweder Haupt- oder Hilfsmuskel, nie beides.
  const togglePrimary = (key: MuscleKey) => {
    setPrimary((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
    setSecondary((list) => list.filter((k) => k !== key));
  };
  const toggleSecondary = (key: MuscleKey) => {
    setSecondary((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
    setPrimary((list) => list.filter((k) => k !== key));
  };

  return {
    name, setName, equipment, setEquipment, primary, secondary, togglePrimary, toggleSecondary, category, setCategory, mode, setMode, note, setNote,
    steps, setStep, addStep, removeStep, link, setLink, linkInvalid: link.trim() !== '' && normalizeLink(link) === null,
    importFromPhoto, aiBusy, aiError, generation,
    canSave, save, archive, isEdit: Boolean(id),
  };
}
