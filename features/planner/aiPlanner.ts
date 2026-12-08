import { AiError, askGemini } from '../nutrition/aiMeal';
import type { MuscleKey } from '../training/muscles';
import type { Exercise } from '../training/types';

export const GOALS = [
  { key: 'muscle', label: 'Muskelaufbau', text: 'Muskelaufbau' },
  { key: 'strength', label: 'Kraft', text: 'Maximalkraft steigern' },
  { key: 'fitness', label: 'Fitness und Abnehmen', text: 'allgemeine Fitness und Fettabbau' },
  { key: 'rehab', label: 'Knie-Reha', text: 'Reha und Stabilisierung des Knies, schonend und schmerzfrei' },
  { key: 'mobility', label: 'Beweglichkeit', text: 'Beweglichkeit und Mobility' },
] as const;
export type GoalKey = (typeof GOALS)[number]['key'];

/** Ort bestimmt, welches Equipment zur Auswahl steht. Null heißt alles. */
export const PLACES = [
  { key: 'gym', label: 'Gym', equipment: null },
  { key: 'home_gear', label: 'Zuhause mit Hanteln und Band', equipment: ['Körpergewicht', 'Kurzhantel', 'Band', 'Kettlebell'] },
  { key: 'home', label: 'Zuhause ohne Geräte', equipment: ['Körpergewicht'] },
] as const;
export type PlaceKey = (typeof PLACES)[number]['key'];

export const EXPERIENCE = [
  { key: 'beginner', label: 'Einsteiger', text: 'Einsteiger oder Wiedereinstieg' },
  { key: 'intermediate', label: 'Fortgeschritten', text: 'Fortgeschritten' },
  { key: 'advanced', label: 'Erfahren', text: 'mehrere Jahre Krafttraining' },
] as const;
export type ExperienceKey = (typeof EXPERIENCE)[number]['key'];

/** Körperdaten für die Gewichtsschätzung. Der Name wird bewusst nicht übergeben. */
export type Body = { gender: 'male' | 'female'; age: number | null; heightCm: number | null; weightKg: number | null };

export type PlannerRequest = {
  goal: GoalKey;
  place: PlaceKey;
  days: number;
  minutes: number;
  wishes: string;
  experience: ExperienceKey;
  body: Body;
};

export type ProposedItem = {
  exercise: Exercise;
  sets: number;
  /** Wiederholungen, bei Zeitübungen Sekunden. */
  reps: number;
  restSec: number;
  /** Startgewicht in kg, nur bei Gewichtsübungen. */
  weight: number | null;
  /** True, wenn das Gewicht aus dem eigenen Training stammt statt von der AI. */
  fromHistory: boolean;
  why: string;
};

export type ProposedDay = { name: string; items: ProposedItem[] };
export type Proposal = { name: string; reason: string; days: ProposedDay[] };

const EXPLOSIVE = /\b(jumps?|jumping|hops?|bounds?|bounding|snatch|clean|jerk|sprints?|depth|plyo\w*)\b/i;
const KNEE_REHAB_MUSCLES: MuscleKey[] = [
  'quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors', 'abs', 'obliques', 'lower_back',
];

function fitsGoal(e: Exercise, goal: GoalKey): boolean {
  // Selbst angelegte Übungen (z. B. vom Physio) stehen immer zur Wahl.
  if (e.isCustom) return true;
  if (goal === 'mobility') return e.category === 'mobility';
  if (goal === 'rehab') {
    return !EXPLOSIVE.test(e.name) && e.equipment !== 'Langhantel' && e.primaryMuscles.some((m) => KNEE_REHAB_MUSCLES.includes(m));
  }
  return true;
}

export function candidatesFor(exercises: Exercise[], place: PlaceKey, goal: GoalKey): Exercise[] {
  const allowed: readonly string[] | null = PLACES.find((p) => p.key === place)?.equipment ?? null;
  return exercises.filter((e) => (!allowed || allowed.includes(e.equipment)) && fitsGoal(e, goal));
}

const SYSTEM = `Du bist ein erfahrener Trainer und stellst einen Trainingsplan zusammen. Du bekommst Ziel, Rahmen und eine Liste verfügbarer Übungen im Format id|name|equipment|muskelgruppe|kategorie|modus. Antworte ausschließlich mit JSON ohne Text davor oder danach, im Format:
{"name":"Ganzkörper Aufbau","reason":"Kurze Begründung in ein bis zwei Sätzen.","days":[{"name":"Ganzkörper A","items":[{"id":12,"sets":3,"reps":10,"restSec":90,"weight":20,"why":"Kurzer Grund"}]}]}
Regeln: verwende ausschließlich ids aus der Liste, jede id höchstens einmal pro Tag. Genau so viele days wie Trainingstage verlangt. Die Zahl der Übungen muss zur Dauer passen (etwa eine Übung pro 8 Minuten, 3 bis 9). Bei modus "time" ist reps die Dauer in Sekunden. Berücksichtige die Wünsche und Einschränkungen genau, bei Schmerzen oder Reha wähle schonende Übungen ohne Sprünge und beginne mit niedriger Belastung. weight ist ein vorsichtiger Startwert in kg und nur bei modus "weight_reps" gesetzt, sonst null. Bei Kurzhantel und Kettlebell gilt er je Hantel, bei Langhantel inklusive Stange. Richte ihn nach Körpergewicht, Geschlecht, Alter, Erfahrung und den Wiederholungen, im Zweifel leichter, bei Reha oder Schmerzen sehr leicht. Alle Texte auf Deutsch.`;

const clamp = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Rundet auf Gewichte, die man auch auflegen kann. */
export function roundWeight(v: unknown): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return null;
  const kg = Math.min(300, v);
  return kg < 10 ? Math.max(1, Math.round(kg)) : Math.round(kg / 2.5) * 2.5;
}

/** Liest die Antwort ein und verwirft alles, was nicht zu einer Übung aus der Liste gehört. */
export function parseProposal(
  text: string,
  candidates: Exercise[],
  maxDays: number,
  lastWeights: Map<number, number> = new Map(),
): Proposal {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new AiError('Antwort ohne JSON', 'response');
  let data: { name?: unknown; reason?: unknown; days?: unknown };
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new AiError('Antwort nicht lesbar', 'response');
  }
  const byId = new Map(candidates.map((e) => [e.id, e]));
  const rawDays = Array.isArray(data.days) ? (data.days as { name?: unknown; items?: unknown }[]) : [];
  const days = rawDays
    .slice(0, maxDays)
    .map((day, index) => {
      const seen = new Set<number>();
      const rawItems = Array.isArray(day?.items) ? (day.items as Record<string, unknown>[]) : [];
      const items: ProposedItem[] = [];
      for (const raw of rawItems) {
        const exercise = byId.get(Number(raw?.id));
        if (!exercise || seen.has(exercise.id)) continue;
        seen.add(exercise.id);
        const weighted = exercise.mode === 'weight_reps';
        const used = weighted ? lastWeights.get(exercise.id) : undefined;
        items.push({
          exercise,
          sets: clamp(raw.sets, 1, 10, 3),
          reps: clamp(raw.reps, 1, 600, exercise.mode === 'time' ? 30 : 10),
          restSec: clamp(raw.restSec, 0, 600, 90),
          weight: used ?? (weighted ? roundWeight(raw.weight) : null),
          fromHistory: used !== undefined,
          why: str(raw.why),
        });
      }
      return { name: str(day?.name) || `Tag ${index + 1}`, items };
    })
    .filter((d) => d.items.length > 0);
  if (days.length === 0) throw new AiError('Die AI hat keine passenden Übungen geliefert, versuche es noch einmal', 'response');
  return { name: str(data.name) || 'AI-Training', reason: str(data.reason), days };
}

function describePerson({ gender, age, heightCm, weightKg }: Body): string {
  return [
    gender === 'female' ? 'weiblich' : 'männlich',
    age ? `${age} Jahre` : null,
    heightCm ? `${heightCm} cm` : null,
    weightKg ? `${weightKg} kg` : null,
  ].filter(Boolean).join(', ');
}

export async function proposePlan(
  request: PlannerRequest,
  exercises: Exercise[],
  apiKey: string,
  lastWeights: Map<number, number>,
): Promise<Proposal> {
  const candidates = candidatesFor(exercises, request.place, request.goal);
  if (candidates.length === 0) throw new AiError('Für diesen Ort gibt es noch keine Übungen', 'response');
  const goal = GOALS.find((g) => g.key === request.goal)?.text ?? request.goal;
  const place = PLACES.find((p) => p.key === request.place)?.label ?? request.place;
  const list = candidates
    .map((e) => `${e.id}|${e.name}|${e.equipment}|${e.muscleGroup}|${e.category}|${e.mode}`)
    .join('\n');
  const experience = EXPERIENCE.find((x) => x.key === request.experience)?.text ?? request.experience;
  const prompt = `Person: ${describePerson(request.body)}\nTrainingserfahrung: ${experience}\nZiel: ${goal}\nOrt: ${place}\nTrainingstage pro Woche: ${request.days}\nDauer je Einheit: ${request.minutes} Minuten\nWünsche und Einschränkungen: ${request.wishes.trim() || 'keine'}\n\nVerfügbare Übungen:\n${list}`;
  return parseProposal(await askGemini(SYSTEM, [{ text: prompt }], apiKey), candidates, request.days, lastWeights);
}
