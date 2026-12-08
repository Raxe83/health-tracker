import type { KneeDetails, Side } from './types';

export const TRIGGERS = [
  'Wetter',
  'Schlechter Schlaf',
  'Stress',
  'Wenig getrunken',
  'Bildschirmzeit',
  'Training',
  'Treppen',
  'Lange gesessen',
  'Essen',
] as const;

export const SIDE_OPTIONS: { value: Side; label: string }[] = [
  { value: 'left', label: 'Links' },
  { value: 'right', label: 'Rechts' },
  { value: 'both', label: 'Beide' },
];

export const KNEE_FLAGS: { key: keyof Omit<KneeDetails, 'flexionDeg'>; label: string }[] = [
  { key: 'swelling', label: 'Schwellung' },
  { key: 'instability', label: 'Instabilität' },
  { key: 'cracking', label: 'Knacken' },
  { key: 'stairsPain', label: 'Schmerz bei Treppen' },
];

export const EMPTY_KNEE_DETAILS: KneeDetails = {
  swelling: false,
  instability: false,
  cracking: false,
  stairsPain: false,
  flexionDeg: null,
};
