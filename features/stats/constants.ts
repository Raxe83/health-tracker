import type { BodyKind } from './types';

export const BODY_KINDS: { key: BodyKind; label: string; unit: string; step: number; fallback: number }[] = [
  { key: 'weight', label: 'Gewicht', unit: 'kg', step: 0.1, fallback: 80 },
  { key: 'thigh', label: 'Oberschenkel', unit: 'cm', step: 0.5, fallback: 55 },
  { key: 'calf', label: 'Wade', unit: 'cm', step: 0.5, fallback: 38 },
  { key: 'knee', label: 'Knie', unit: 'cm', step: 0.5, fallback: 38 },
];

export const WEEKLY_TRAINING_GOAL = 3;
export const VOLUME_WEEKS = 8;
export const PAIN_DAYS = 28;
export const BODY_DAYS = 90;
/** Ab so vielen Tagen je Gruppe zeigt die Auswertung Schmerz nach Training an. */
export const MIN_DAYS_FOR_INSIGHT = 3;
