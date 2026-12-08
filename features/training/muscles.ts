export type MuscleKey =
  | 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques'
  | 'traps' | 'lats' | 'lower_back' | 'glutes' | 'quads' | 'hamstrings'
  | 'adductors' | 'abductors' | 'calves';

export type Muscle = { key: MuscleKey; label: string; group: string };

/** Alle Muskeln mit deutschem Namen und der groben Gruppe, die für Filter und "Ähnliche" genutzt wird. */
export const MUSCLES: Muscle[] = [
  { key: 'chest', label: 'Brust', group: 'Brust' },
  { key: 'shoulders', label: 'Schultern', group: 'Schultern' },
  { key: 'biceps', label: 'Bizeps', group: 'Arme' },
  { key: 'triceps', label: 'Trizeps', group: 'Arme' },
  { key: 'forearms', label: 'Unterarme', group: 'Arme' },
  { key: 'abs', label: 'Bauch', group: 'Rumpf' },
  { key: 'obliques', label: 'Seitliche Bauchmuskeln', group: 'Rumpf' },
  { key: 'traps', label: 'Trapezmuskel', group: 'Rücken' },
  { key: 'lats', label: 'Latissimus', group: 'Rücken' },
  { key: 'lower_back', label: 'Unterer Rücken', group: 'Rücken' },
  { key: 'glutes', label: 'Gesäß', group: 'Gesäß' },
  { key: 'quads', label: 'Oberschenkel vorne', group: 'Beine' },
  { key: 'hamstrings', label: 'Oberschenkel hinten', group: 'Beine' },
  { key: 'adductors', label: 'Adduktoren', group: 'Beine' },
  { key: 'abductors', label: 'Abduktoren', group: 'Beine' },
  { key: 'calves', label: 'Waden', group: 'Beine' },
];

const BY_KEY = new Map(MUSCLES.map((m) => [m.key as string, m]));

export const muscleLabel = (key: string): string => BY_KEY.get(key)?.label ?? key;

/** Gespeichert wird als kommagetrennte Liste, unbekannte Einträge fallen weg. */
export function parseMuscles(value: string | null | undefined): MuscleKey[] {
  if (!value) return [];
  return value
    .split(',')
    .map((v) => v.trim())
    .filter((v): v is MuscleKey => BY_KEY.has(v));
}

export const serializeMuscles = (list: MuscleKey[]): string => list.join(',');

/** Grobe Muskelgruppe der Hauptmuskeln, damit Filter und Ersatzvorschläge weiter funktionieren. */
export function groupOfMuscles(primary: MuscleKey[]): string {
  const first = primary[0];
  return (first && BY_KEY.get(first)?.group) || 'Ganzkörper';
}

export const EQUIPMENT = [
  'Körpergewicht',
  'Langhantel',
  'Kurzhantel',
  'Maschine',
  'Kabelzug',
  'Band',
  'Kettlebell',
  'Sonstiges',
] as const;
