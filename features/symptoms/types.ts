export type Side = 'left' | 'right' | 'both';

export type KneeDetails = {
  swelling: boolean;
  instability: boolean;
  cracking: boolean;
  stairsPain: boolean;
  flexionDeg: number | null;
};

export type SymptomType = {
  id: number;
  key: string;
  name: string;
  sortOrder: number;
  jointDetails: boolean;
};

export type SymptomLog = {
  id: number;
  typeId: number;
  typeKey: string;
  typeName: string;
  loggedAt: string;
  severity: number;
  side: Side | null;
  triggers: string[];
  medication: string | null;
  kneeDetails: KneeDetails | null;
  note: string | null;
};

export type SymptomLogInput = Omit<SymptomLog, 'id' | 'typeKey' | 'typeName'>;

export type DailyMax = { key: string; max: number | null };
