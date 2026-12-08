export type BodyKind = 'weight' | 'thigh' | 'calf' | 'knee';

export type Measurement = { id: number; day: string; kind: BodyKind; value: number };

export type WeekBucket = { week: string; sessions: number; volume: number };

export type ExerciseOption = { id: number; name: string };

/** Ein Punkt der Kraftkurve: bestes Gewicht der Einheit, bei Übungen ohne Gewicht die Wiederholungen. */
export type ProgressPoint = { day: string; value: number };

export type PainVsTraining = {
  afterAvg: number | null;
  otherAvg: number | null;
  afterCount: number;
  otherCount: number;
};
