/** Auswahl im Onboarding. Eigene Symptome und Erinnerungen lassen sich später jederzeit ergänzen. */

export const SYMPTOM_SUGGESTIONS = [
  'Knie',
  'Rücken',
  'Schulter',
  'Hüfte',
  'Kopfschmerzen',
  'Migräne',
  'Nebenhöhlen',
  'Magen und Darm',
  'Zyklus',
  'Schlaf',
] as const;

/** Gelenke bekommen beim Eintragen zusätzliche Details wie Schwellung oder Instabilität. */
export const JOINTS: string[] = ['Knie', 'Schulter', 'Hüfte'];


export type ReminderKey = 'training' | 'supplements' | 'water' | 'weight' | 'symptoms';

export type ReminderSuggestion = {
  key: ReminderKey;
  title: string;
  note: string | null;
  hour: number;
  minute: number;
  /** Feste Wochentage (0 = Montag), sonst täglich. Training nutzt die gewählten Trainingstage. */
  weekdays: number[] | null;
  label: string;
};

export const REMINDER_SUGGESTIONS: ReminderSuggestion[] = [
  { key: 'training', title: 'Heute ist Trainingstag', note: 'Dein Training wartet in der App.', hour: 17, minute: 0, weekdays: null, label: 'An Trainingstagen' },
  { key: 'supplements', title: 'Supplements nehmen', note: 'Zum Beispiel Kreatin oder Vitamine.', hour: 9, minute: 0, weekdays: null, label: 'Täglich' },
  { key: 'water', title: 'Wasser trinken', note: 'Ein großes Glas zwischendurch.', hour: 14, minute: 0, weekdays: null, label: 'Täglich' },
  { key: 'weight', title: 'Gewicht eintragen', note: 'Morgens nüchtern wiegen.', hour: 8, minute: 0, weekdays: [0], label: 'Montags' },
  { key: 'symptoms', title: 'Wie geht es dir heute?', note: 'Trag deine Beschwerden kurz ein.', hour: 20, minute: 30, weekdays: null, label: 'Täglich' },
];
