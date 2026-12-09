import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BarChart, type Bar } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Chip } from '@/components/ui/Chip';
import { ampel, colors, severityColor, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { ProgressSection } from '@/features/progress/components/ProgressSection';
import { useProgress } from '@/features/progress/useProgress';
import { useSymptomTypes } from '@/features/symptoms/hooks/useSymptoms';
import { BODY_KINDS, MIN_DAYS_FOR_INSIGHT } from '@/features/stats/constants';
import {
  shortDate,
  useBodySeries,
  useExerciseOptions,
  useExerciseSeries,
  usePainChart,
  useWeeklyBuckets,
} from '@/features/stats/hooks/useStats';
import type { BodyKind } from '@/features/stats/types';

const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
const volumeText = (v: number) => (v >= 1000 ? `${fmt(v / 1000)}t` : String(Math.round(v)));

/** Alle Verlaufs-Grafiken, die nicht auf dem Heute-Screen stehen. */
export function HistorySections() {
  const progress = useProgress();
  return (
    <>
      <ProgressSection data={progress} />
      <BodySection />
      <VolumeSection />
      <StrengthSection />
      <PainSection />
    </>
  );
}

function BodySection() {
  const router = useRouter();
  const [kind, setKind] = useState<BodyKind>('weight');
  const series = useBodySeries(kind);
  const config = BODY_KINDS.find((k) => k.key === kind) ?? BODY_KINDS[0];
  const first = series.entries[0];
  const last = series.entries.at(-1);
  const change = first && last && first.id !== last.id ? last.value - first.value : null;

  return (
    <Card>
      <CardHeader icon={ICONS.body} sub="Letzte 90 Tage" title="Körper" />
      <ScrollView contentContainerStyle={styles.chips} horizontal showsHorizontalScrollIndicator={false}>
        {BODY_KINDS.map((k) => (
          <Chip key={k.key} label={k.label} onPress={() => setKind(k.key)} selected={kind === k.key} />
        ))}
      </ScrollView>
      {series.latest && (
        <Text style={styles.big}>
          {fmt(series.latest.value)} {config.unit}
          {change !== null && (
            <Text style={styles.sub}>{`   ${change > 0 ? '+' : ''}${fmt(change)} ${config.unit} im Zeitraum`}</Text>
          )}
        </Text>
      )}
      {series.points.length === 0 ? (
        <EmptyState
          action={<Button label="Messung eintragen" onPress={() => router.push('/body-entry')} variant="secondary" />}
          body={`Noch kein Wert für ${config.label} in den letzten 90 Tagen.`}
          compact
          icon={ICONS.body}
          title="Keine Messung"
        />
      ) : (
        <LineChart points={series.points} unit={config.unit} />
      )}
    </Card>
  );
}

function VolumeSection() {
  const buckets = useWeeklyBuckets();
  const max = Math.max(0, ...buckets.map((b) => b.volume));
  const total = buckets.reduce((sum, b) => sum + b.sessions, 0);
  const bars: Bar[] = buckets.map((b, i) => ({
    key: b.week,
    label: shortDate(b.week).slice(0, 5),
    value: b.volume,
    display: b.volume > 0 ? volumeText(b.volume) : '',
    color: colors.accent,
    marker: i === buckets.length - 1,
  }));

  return (
    <Card>
      <CardHeader icon={ICONS.trend} sub="Gewicht mal Wiederholungen" title="Wochenvolumen" />
      {total === 0 ? (
        <EmptyState body="Sobald du Trainings beendest, siehst du hier dein Volumen pro Woche." compact icon={ICONS.trend} title="Noch kein Training" />
      ) : (
        <>
          <BarChart bars={bars} max={max} />
          <Text style={styles.sub}>{total} Einheiten in 8 Wochen. Der Punkt markiert die aktuelle Woche.</Text>
        </>
      )}
    </Card>
  );
}

function StrengthSection() {
  const options = useExerciseOptions();
  const [selected, setSelected] = useState<number | null>(null);
  const activeId = selected ?? options[0]?.id ?? null;
  const series = useExerciseSeries(activeId);

  return (
    <Card>
      <CardHeader icon={ICONS.line} sub="Verlauf pro Übung" title="Kraftkurve" />
      {options.length === 0 ? (
        <EmptyState body="Sobald du ein Training beendet hast, siehst du hier den Verlauf je Übung." compact icon={ICONS.line} title="Noch keine Daten" />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.chips} horizontal showsHorizontalScrollIndicator={false}>
            {options.map((o) => (
              <Chip key={o.id} label={o.name} onPress={() => setSelected(o.id)} selected={activeId === o.id} />
            ))}
          </ScrollView>
          <LineChart color={ampel.good} points={series.points} unit={series.unit} />
          <Text style={styles.sub}>
            {series.unit === 'kg' ? 'Bestes Gewicht pro Einheit.' : 'Wiederholungen pro Einheit.'}
          </Text>
        </>
      )}
    </Card>
  );
}

function PainSection() {
  const types = useSymptomTypes();
  const [typeId, setTypeId] = useState<number | undefined>(undefined);
  const chart = usePainChart(typeId);
  const workoutDays = new Set(chart.workoutDays);
  const { insight } = chart;
  const enough = insight.afterCount >= MIN_DAYS_FOR_INSIGHT && insight.otherCount >= MIN_DAYS_FOR_INSIGHT;

  const bars: Bar[] = chart.daily.map((d) => ({
    key: d.key,
    label: '',
    value: d.max,
    color: d.max === null ? colors.border : severityColor(d.max),
    marker: workoutDays.has(d.key),
  }));

  return (
    <Card>
      <CardHeader icon={ICONS.symptom} sub="Letzte 28 Tage" title="Schmerz und Training" />
      {types.length === 0 ? (
        <EmptyState body="Lege im Tab Symptome ein Symptom an, um den Verlauf zu sehen." compact icon={ICONS.symptom} title="Noch kein Symptom" />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.chips} horizontal showsHorizontalScrollIndicator={false}>
            <Chip label="Alle" onPress={() => setTypeId(undefined)} selected={typeId === undefined} />
            {types.map((t) => (
              <Chip key={t.id} label={t.name} onPress={() => setTypeId(t.id)} selected={typeId === t.id} />
            ))}
          </ScrollView>
          <BarChart bars={bars} max={10} showLabels={false} />
          <View style={styles.captionRow}>
            <Text style={styles.caption}>{chart.daily[0] ? shortDate(chart.daily[0].key) : ''}</Text>
            <Text style={styles.caption}>Punkt = Trainingstag</Text>
            <Text style={styles.caption}>heute</Text>
          </View>
          <Text style={styles.text}>
            {enough
              ? `Am Tag nach dem Training lag der höchste Schmerz im Schnitt bei ${fmt(insight.afterAvg ?? 0)}, an den anderen Tagen bei ${fmt(insight.otherAvg ?? 0)}.`
              : `Für einen Vergleich brauche ich mindestens ${MIN_DAYS_FOR_INSIGHT} Tage mit Eintrag nach Training und ${MIN_DAYS_FOR_INSIGHT} ohne.`}
          </Text>
          <Text style={styles.sub}>Nur ein Hinweis, kein Beweis. Tage ohne Eintrag zählen nicht mit.</Text>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm, paddingRight: spacing.lg },
  big: { color: colors.text, fontSize: 28, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  captionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  caption: { color: colors.textMuted, fontSize: 12 },
});
