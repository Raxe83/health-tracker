import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LineChart } from '@/components/charts/LineChart';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ampel, colors, spacing } from '@/constants/theme';
import { useExerciseSeries } from '@/features/stats/hooks/useStats';
import { BodyMap } from '@/features/training/components/BodyMap';
import { catalogImage } from '@/features/training/catalogImport';
import { CATEGORY_LABELS, MODE_LABELS } from '@/features/training/constants';
import { useExerciseDetail } from '@/features/training/hooks/useExerciseDetail';
import { muscleLabel } from '@/features/training/muscles';
import type { Exercise } from '@/features/training/types';

const TABS = ['Info', 'Ausführung', 'Historie'] as const;
type Tab = (typeof TABS)[number];

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const dayLabel = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;

export default function ExerciseDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exerciseId = Number(id);
  const detail = useExerciseDetail(exerciseId);
  const [tab, setTab] = useState<Tab>('Info');

  const { exercise } = detail;
  if (!exercise) return null;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: exercise.name }} />
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Chip key={t} label={t} onPress={() => setTab(t)} selected={tab === t} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'Info' && <InfoTab exercise={exercise} />}
        {tab === 'Ausführung' && <HowTab exercise={exercise} pinned={detail.pinned.map((n) => n.text)} />}
        {tab === 'Historie' && <HistoryTab detail={detail} exercise={exercise} />}
        <Button
          label="Übung bearbeiten"
          onPress={() => router.push({ pathname: '/exercise-form', params: { id: String(exercise.id) } })}
          variant="secondary"
        />
      </ScrollView>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function InfoTab({ exercise }: { exercise: Exercise }) {
  const { primaryMuscles, secondaryMuscles } = exercise;
  const hasMuscles = primaryMuscles.length + secondaryMuscles.length > 0;
  return (
    <>
      <Card>
        <Row label="Equipment" value={exercise.equipment} />
      </Card>
      <Card>
        <View style={styles.muscles}>
          <View style={styles.muscleList}>
            {primaryMuscles.map((m) => (
              <Text key={m} style={styles.musclePrimary}>{muscleLabel(m)}</Text>
            ))}
            {secondaryMuscles.map((m) => (
              <Text key={m} style={styles.muscleSecondary}>{muscleLabel(m)}</Text>
            ))}
            {!hasMuscles && <Text style={styles.muted}>Noch keine Muskeln hinterlegt. Ergänze sie über Bearbeiten.</Text>}
          </View>
          <BodyMap height={170} primary={primaryMuscles} secondary={secondaryMuscles} />
        </View>
      </Card>
      <Card>
        <Row label="Art" value={CATEGORY_LABELS[exercise.category]} />
      </Card>
      <Card>
        <Row label="Metriken" value={MODE_LABELS[exercise.mode]} />
      </Card>
    </>
  );
}

function HowTab({ exercise, pinned }: { exercise: Exercise; pinned: string[] }) {
  return (
    <>
      {exercise.images.length > 0 && (
        <Card>
          <SectionTitle>Bewegung</SectionTitle>
          <View style={styles.images}>
            {exercise.images.slice(0, 2).map((path) => (
              <Image key={path} resizeMode="cover" source={{ uri: catalogImage(path) }} style={styles.image} />
            ))}
          </View>
          <Text style={styles.muted}>Start- und Endposition. Die Bilder werden aus dem Internet geladen.</Text>
        </Card>
      )}
      {exercise.link && (
        <Card>
          <SectionTitle>Video</SectionTitle>
          <Text numberOfLines={1} style={styles.muted}>{exercise.link}</Text>
          <Button label="Video öffnen" onPress={() => Linking.openURL(exercise.link as string)} variant="secondary" />
        </Card>
      )}
      {exercise.instructions.length > 0 && (
        <Card>
          <SectionTitle>Ausführung</SectionTitle>
          {exercise.instructions.map((step, index) => (
            <View key={step} style={styles.step}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </Card>
      )}
      {(exercise.note || exercise.instructions.length === 0) && (
        <Card>
          <SectionTitle>Eigene Hinweise</SectionTitle>
          <Text style={exercise.note ? styles.text : styles.muted}>
            {exercise.note ?? 'Noch keine Hinweise. Ergänze sie über Bearbeiten.'}
          </Text>
        </Card>
      )}
      {pinned.length > 0 && (
        <Card>
          <SectionTitle>Angeheftete Notizen</SectionTitle>
          {pinned.map((text) => (
            <Text key={text} style={styles.text}>{text}</Text>
          ))}
        </Card>
      )}
    </>
  );
}

function HistoryTab({ detail, exercise }: { detail: ReturnType<typeof useExerciseDetail>; exercise: Exercise }) {
  const series = useExerciseSeries(exercise.id);
  const { history } = detail;
  const isWeight = exercise.mode === 'weight_reps';
  const unit = exercise.mode === 'time' ? 's' : 'Wdh.';

  if (history.workouts === 0) {
    return (
      <Card>
        <Text style={styles.muted}>Noch kein beendetes Training mit dieser Übung.</Text>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <View style={styles.stats}>
          <Stat label="Workouts" value={String(history.workouts)} />
          {isWeight && history.bestWeight !== null ? (
            <Stat label="Bestes Gewicht" value={`${fmt(history.bestWeight)} kg`} />
          ) : (
            <Stat label="Beste Leistung" value={`${history.bestReps ?? 0} ${unit}`} />
          )}
        </View>
        <LineChart color={ampel.good} points={series.points} unit={series.unit} />
      </Card>
      {history.entries.map((entry) => (
        <Card key={entry.sessionId}>
          <Text style={styles.entryTitle}>{dayLabel(entry.day)}  ·  {entry.name}</Text>
          {entry.sets.map((s) => (
            <View key={s.setIndex} style={styles.setRow}>
              <Text style={styles.setIndex}>{s.setIndex + 1}</Text>
              <Text style={styles.setValue}>
                {isWeight && s.weight !== null ? `${fmt(s.weight)} kg  ×  ${s.reps}` : `${s.reps} ${unit}`}
              </Text>
            </View>
          ))}
        </Card>
      ))}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  tabs: { flexDirection: 'row', gap: spacing.sm, padding: spacing.lg, paddingBottom: 0 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowValue: { color: colors.textMuted, fontSize: 16 },
  muscles: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  muscleList: { flex: 1, gap: spacing.sm },
  musclePrimary: { color: colors.text, fontSize: 17, fontWeight: '600' },
  muscleSecondary: { color: colors.textMuted, fontSize: 15 },
  muted: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  images: { gap: spacing.sm },
  image: { width: '100%', aspectRatio: 3 / 2, borderRadius: 10, backgroundColor: colors.surfaceRaised },
  step: { flexDirection: 'row', gap: spacing.md },
  stepNumber: { color: colors.accent, fontSize: 15, fontWeight: '700', width: 18 },
  stepText: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 22 },
  stats: { flexDirection: 'row', justifyContent: 'space-around' },
  stat: { alignItems: 'center', gap: 2 },
  statValue: { color: colors.text, fontSize: 24, fontWeight: '700' },
  entryTitle: { color: colors.textMuted, fontSize: 13 },
  setRow: { flexDirection: 'row', gap: spacing.lg },
  setIndex: { color: colors.textMuted, fontSize: 15, width: 24 },
  setValue: { color: colors.text, fontSize: 15 },
});
