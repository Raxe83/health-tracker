import { AiError, askGemini, type Part, type PhotoInput } from '../nutrition/aiMeal';
import { CATEGORIES, MODES } from './constants';
import { EQUIPMENT, MUSCLES, parseMuscles, type MuscleKey } from './muscles';
import type { ExerciseCategory, ExerciseMode } from './types';

export type ExerciseSuggestion = {
  name: string;
  category: ExerciseCategory;
  mode: ExerciseMode;
  equipment: string;
  primary: MuscleKey[];
  secondary: MuscleKey[];
  steps: string[];
  note: string | null;
  link: string | null;
};

const PROMPT = `Du liest eine Übungsbeschreibung von einem Screenshot, z. B. einem Instagram-Post oder Reel mit Text. Gib die Übung so wieder, wie sie dort beschrieben ist, erfinde nichts dazu. Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"name":"Spanish Squat","category":"rehab","mode":"time","equipment":"Band","primary":["quads"],"secondary":["glutes"],"steps":["Band hinter den Knien befestigen.","Hüfte nach hinten schieben und halten."],"note":"3 x 30 Sekunden","link":null}
Regeln: alles auf Deutsch, der name darf der geläufige englische Name bleiben. category ist eine von: ${CATEGORIES.join(', ')} (strength = Kraft, rehab = Reha/Physio, mobility = Beweglichkeit, cardio = Ausdauer). mode ist eine von: ${MODES.join(', ')} (time, wenn die Übung über Sekunden läuft, reps nur mit Körpergewicht, weight_reps mit Zusatzgewicht). equipment ist eine von: ${EQUIPMENT.join(', ')}. primary und secondary sind Listen aus: ${MUSCLES.map((m) => m.key).join(', ')}. steps sind kurze, klare Ausführungsschritte ohne Nummerierung, höchstens 8. note enthält Empfehlungen wie Sätze, Wiederholungen oder Dauer und Hinweise zum Schmerz, sonst null. link ist eine Internetadresse, die sichtbar im Screenshot steht, sonst null. Wenn keine Übung erkennbar ist, antworte {"name":""}.`;

const asList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).map((s) => s.trim()) : [];

/** Liest eine Übung aus Screenshots und prüft alle Werte gegen die in der App erlaubten Auswahlen. */
export async function readExerciseFromPhotos(photos: PhotoInput[], apiKey: string): Promise<ExerciseSuggestion | null> {
  const parts: Part[] = photos.map((p) => ({ inline_data: { mime_type: p.mimeType, data: p.base64 } }));
  const text = await askGemini(PROMPT, [...parts, { text: 'Lies die Übung von diesen Screenshots.' }], apiKey);
  return parseExercise(text);
}

function parseExercise(text: string): ExerciseSuggestion | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new AiError('Antwort ohne JSON', 'response');
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new AiError('Antwort nicht lesbar', 'response');
  }
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (!name) return null;
  const primary = parseMuscles(asList(data.primary).join(','));
  const secondary = parseMuscles(asList(data.secondary).join(',')).filter((k) => !primary.includes(k));
  const link = typeof data.link === 'string' && /^https?:\/\//i.test(data.link.trim()) ? data.link.trim() : null;
  const note = typeof data.note === 'string' && data.note.trim() ? data.note.trim() : null;
  return {
    name,
    category: CATEGORIES.includes(data.category as ExerciseCategory) ? (data.category as ExerciseCategory) : 'strength',
    mode: MODES.includes(data.mode as ExerciseMode) ? (data.mode as ExerciseMode) : 'reps',
    equipment: (EQUIPMENT as readonly string[]).includes(data.equipment as string) ? (data.equipment as string) : 'Sonstiges',
    primary,
    secondary,
    steps: asList(data.steps).slice(0, 8),
    note,
    link,
  };
}
