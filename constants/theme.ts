import type { TextStyle, ViewStyle } from 'react-native';

export const colors = {
  bg: '#0B0B0C',
  surface: '#161618',
  surfaceRaised: '#202024',
  /** Für dezent getönte Felder, z. B. Hero-Karten oder aktive Hinweise. */
  surfaceTint: 'rgba(198,244,50,0.08)',
  border: '#2E2E34',
  /** Deutlicher sichtbare Trennlinie für hervorgehobene Rahmen. */
  borderStrong: '#3C3C44',
  text: '#F5F5F4',
  textMuted: '#A1A1AA',
  /** Fast weißer Grauton für sekundäre Beschriftungen, die mehr Gewicht brauchen. */
  textSubtle: '#C7C7CA',
  accent: '#C6F432',
  accentSoft: 'rgba(198,244,50,0.16)',
  onAccent: '#0B0B0C',
  danger: '#F87171',
  success: '#4ADE80',
  warning: '#FACC15',
  info: '#60A5FA',
} as const;

/** Bewertungsampel für Trainingsergebnisse. */
export const ampel = {
  good: '#4ADE80',
  same: '#FACC15',
  bad: '#F87171',
  neutral: '#A1A1AA',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, xl: 22, pill: 999 } as const;

/** Typografie-Skala, zum Spreaden in StyleSheet.create. */
export const typography = {
  display: { fontSize: 32, fontWeight: '700', lineHeight: 38 },
  h1: { fontSize: 24, fontWeight: '700', lineHeight: 30 },
  h2: { fontSize: 20, fontWeight: '700', lineHeight: 26 },
  h3: { fontSize: 17, fontWeight: '600', lineHeight: 24 },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  overline: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
} as const satisfies Record<string, TextStyle>;

/** Dezente Schatten für Hero-Karten und schwebende Elemente. */
export const elevation = {
  low: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  high: {
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const satisfies Record<string, ViewStyle>;

const SEVERITY_COLORS = {
  low: '#4ADE80',
  mild: '#FACC15',
  high: '#FB923C',
  severe: '#F87171',
} as const;

/** Farbe zur Schmerzstärke 0-10: grün, gelb, orange, rot. */
export function severityColor(value: number): string {
  if (value <= 2) return SEVERITY_COLORS.low;
  if (value <= 5) return SEVERITY_COLORS.mild;
  if (value <= 7) return SEVERITY_COLORS.high;
  return SEVERITY_COLORS.severe;
}
