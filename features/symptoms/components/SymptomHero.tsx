import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { HeroCard, StatFooter } from '@/components/ui/HeroCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { colors, severityColor, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import type { TypeTrend } from '../hooks/useSymptoms';
import type { DailyMax } from '../types';
import { TrendBars } from './TrendBars';
import { TrendByType } from './TrendByType';

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

function word(value: number | null): string {
  if (value === null) return 'Kein Eintrag';
  if (value === 0) return 'Schmerzfrei';
  if (value <= 2) return 'Leicht';
  if (value <= 5) return 'Mäßig';
  if (value <= 7) return 'Stark';
  return 'Sehr stark';
}

type Props = {
  /** Höchster Wert je Tag, der letzte Eintrag ist heute. */
  trend: DailyMax[];
  /** Zahl der Einträge heute im aktuellen Filter. */
  todayCount: number;
  /** Verlauf je Symptom. Mit Wert werden die Säulen getrennt nach Symptom gezeigt, sonst eine gemeinsame Reihe. */
  byType?: TypeTrend[];
};

/**
 * Hero des Symptome-Tabs im Stil des Ernährungstabs: Ring mit dem höchsten Wert von heute in der Ampelfarbe,
 * daneben die Einordnung, darunter der Verlauf und Kennzahlen für den ganzen Zeitraum.
 */
export function SymptomHero({ trend, todayCount, byType }: Props) {
  const today = trend.at(-1)?.max ?? null;
  const tone = today === null ? colors.accent : severityColor(today);
  const values = trend.map((d) => d.max).filter((v): v is number => v !== null);
  const avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null;
  const peak = values.length > 0 ? Math.max(...values) : null;

  return (
    <HeroCard glow={tone}>
      <View style={styles.top}>
        <ProgressRing color={today === null ? colors.surfaceRaised : tone} ratio={today === null ? 0 : today / 10} size={112} stroke={12}>
          <SymbolView name={ICONS.symptom} size={16} tintColor={colors.accent} />
          <Text style={[styles.ringValue, today !== null && { color: tone }]}>{today ?? '-'}</Text>
          <Text style={styles.ringLabel}>von 10</Text>
        </ProgressRing>
        <View style={styles.text}>
          <Text style={styles.overline}>Heute</Text>
          <Text style={[styles.word, today !== null && { color: tone }]}>{word(today)}</Text>
          <Text style={styles.sub}>
            {todayCount === 0 ? 'Noch nichts eingetragen' : `${todayCount} ${todayCount === 1 ? 'Eintrag' : 'Einträge'} heute`}
          </Text>
        </View>
      </View>
      {byType ? <TrendByType items={byType} /> : <TrendBars days={trend} />}
      <StatFooter
        stats={[
          { label: 'Schnitt', value: avg === null ? '-' : fmt(avg), color: avg === null ? undefined : severityColor(avg) },
          { label: 'Höchster', value: peak === null ? '-' : String(peak), color: peak === null ? undefined : severityColor(peak) },
          { label: 'Tage', value: `${values.length}/${trend.length}` },
        ]}
      />
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringValue: { color: colors.text, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 34 },
  ringLabel: { color: colors.textMuted, fontSize: 11 },
  text: { flex: 1, gap: 2 },
  overline: { color: colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  word: { color: colors.text, fontSize: 24, fontWeight: '800' },
  sub: { color: colors.textMuted, fontSize: 13 },
});
