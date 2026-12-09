import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { LineChart } from '@/components/charts/LineChart';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SheetHeader } from '@/components/ui/SheetHeader';
import { ampel, colors, radius, spacing, typography } from '@/constants/theme';
import { useExerciseSeries } from '@/features/stats/hooks/useStats';
import { BodyMap } from '@/features/training/components/BodyMap';
import { catalogImage } from '@/features/training/catalogImport';
import { CATEGORY_LABELS, MODE_LABELS } from '@/features/training/constants';
import { useExerciseDetail } from '@/features/training/hooks/useExerciseDetail';
import { muscleLabel } from '@/features/training/muscles';
import type { Exercise } from '@/features/training/types';

const TABS = ['Ausführung', 'Info', 'Historie'] as const;
type Tab = (typeof TABS)[number];

const symbol = (ios: string, android: string) => ({ ios, android, web: android }) as SymbolViewProps['name'];
const ICONS = {
  video: symbol('play.circle.fill', 'play_circle'),
  open: symbol('arrow.up.right.square', 'open_in_new'),
  note: symbol('lightbulb.fill', 'lightbulb'),
  pin: symbol('pin.fill', 'push_pin'),
};

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const dayLabel = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;

/** Übung als Sheet von unten: Muskeln auf einen Blick, darunter Ausführung, Info und Historie. */
export default function ExerciseDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useExerciseDetail(Number(id));
  const [tab, setTab] = useState<Tab>('Ausführung');

  const { exercise } = detail;
  if (!exercise) return null;

  return (
    <View style={styles.screen}>
      <SheetHeader sub={`${CATEGORY_LABELS[exercise.category]}  ·  ${exercise.equipment}`} title={exercise.name} />
      <MusclePills exercise={exercise} />
      <View style={styles.switch}>
        <SegmentedControl onChange={setTab} options={TABS} value={tab} />
      </View>
      <ScrollView contentContainerStyle={styles.content} nestedScrollEnabled>
        <Animated.View entering={FadeIn.duration(220)} key={tab} style={styles.tab}>
          {tab === 'Ausführung' && <HowTab exercise={exercise} pinned={detail.pinned.map((n) => n.text)} />}
          {tab === 'Info' && <InfoTab exercise={exercise} />}
          {tab === 'Historie' && <HistoryTab detail={detail} exercise={exercise} />}
        </Animated.View>
        <Button
          label="Übung bearbeiten"
          onPress={() => router.push({ pathname: '/exercise-form', params: { id: String(exercise.id) } })}
          size="sm"
          variant="tertiary"
        />
      </ScrollView>
    </View>
  );
}

/** Hauptmuskeln hervorgehoben, Hilfsmuskeln dezent, direkt unter dem Titel. */
function MusclePills({ exercise }: { exercise: Exercise }) {
  const { primaryMuscles, secondaryMuscles } = exercise;
  if (primaryMuscles.length + secondaryMuscles.length === 0) return null;
  return (
    <ScrollView contentContainerStyle={styles.pills} horizontal showsHorizontalScrollIndicator={false} style={styles.pillScroll}>
      {primaryMuscles.map((m) => (
        <Text key={m} style={[styles.pill, styles.pillPrimary]}>
          {muscleLabel(m)}
        </Text>
      ))}
      {secondaryMuscles.map((m) => (
        <Text key={m} style={styles.pill}>
          {muscleLabel(m)}
        </Text>
      ))}
    </ScrollView>
  );
}

/** Getönte Fläche mit Symbol und Überschrift. */
function Panel({ icon, title, children }: { icon?: SymbolViewProps['name']; title: string; children: ReactNode }) {
  return (
    <View style={styles.panel}>
      <View style={styles.panelHead}>
        {icon && <SymbolView name={icon} size={16} tintColor={colors.accent} />}
        <Text style={styles.overline}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function HowTab({ exercise, pinned }: { exercise: Exercise; pinned: string[] }) {
  const images = exercise.images.slice(0, 2);
  return (
    <>
      {images.length > 0 && (
        <View style={styles.images}>
          {images.map((path, i) => (
            <View key={path} style={styles.imageWrap}>
              <Image resizeMode="cover" source={{ uri: catalogImage(path) }} style={styles.image} />
              <Text style={styles.imageTag}>{i === 0 ? 'Start' : 'Ende'}</Text>
            </View>
          ))}
        </View>
      )}

      {exercise.instructions.length > 0 && (
        <View style={styles.steps}>
          {exercise.instructions.map((step, index) => {
            const last = index === exercise.instructions.length - 1;
            return (
              <Animated.View entering={FadeInDown.delay(50 * index).duration(260)} key={step} style={styles.step}>
                <View style={styles.stepRail}>
                  <View style={styles.stepDot}>
                    <Text style={styles.stepNumber}>{index + 1}</Text>
                  </View>
                  {!last && <View style={styles.stepLine} />}
                </View>
                <Text style={[styles.stepText, !last && styles.stepTextGap]}>{step}</Text>
              </Animated.View>
            );
          })}
        </View>
      )}

      {exercise.link && (
        <PressableScale accessibilityRole="link" onPress={() => Linking.openURL(exercise.link as string)} style={styles.video}>
          <SymbolView name={ICONS.video} size={30} tintColor={colors.accent} />
          <View style={styles.videoText}>
            <Text style={styles.videoTitle}>Video ansehen</Text>
            <Text numberOfLines={1} style={styles.muted}>
              {exercise.link}
            </Text>
          </View>
          <SymbolView name={ICONS.open} size={18} tintColor={colors.textMuted} />
        </PressableScale>
      )}

      {(exercise.note || exercise.instructions.length === 0) && (
        <Panel icon={ICONS.note} title="Eigene Hinweise">
          <Text style={exercise.note ? styles.text : styles.muted}>
            {exercise.note ?? 'Noch keine Hinweise. Ergänze sie über Bearbeiten.'}
          </Text>
        </Panel>
      )}

      {pinned.length > 0 && (
        <Panel icon={ICONS.pin} title="Angeheftete Notizen">
          {pinned.map((text) => (
            <Text key={text} style={styles.text}>
              {text}
            </Text>
          ))}
        </Panel>
      )}

      {images.length > 0 && <Text style={styles.footnote}>Bilder zeigen Start- und Endposition und werden aus dem Internet geladen.</Text>}
    </>
  );
}

function InfoTab({ exercise }: { exercise: Exercise }) {
  const hasMuscles = exercise.primaryMuscles.length + exercise.secondaryMuscles.length > 0;
  return (
    <>
      <View style={styles.tiles}>
        <Tile label="Equipment" value={exercise.equipment} />
        <Tile label="Art" value={CATEGORY_LABELS[exercise.category]} />
        <Tile label="Metriken" value={MODE_LABELS[exercise.mode]} />
      </View>
      <View style={styles.bodyCard}>
        <BodyMap height={260} primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
        {!hasMuscles && <Text style={styles.muted}>Noch keine Muskeln hinterlegt. Ergänze sie über Bearbeiten.</Text>}
      </View>
    </>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.overline}>{label}</Text>
      <Text numberOfLines={2} style={styles.tileValue}>
        {value}
      </Text>
    </View>
  );
}

function HistoryTab({ detail, exercise }: { detail: ReturnType<typeof useExerciseDetail>; exercise: Exercise }) {
  const series = useExerciseSeries(exercise.id);
  const { history } = detail;
  const isWeight = exercise.mode === 'weight_reps';
  const unit = exercise.mode === 'time' ? 's' : 'Wdh.';

  if (history.workouts === 0) {
    return (
      <View style={styles.panel}>
        <Text style={styles.muted}>Noch kein beendetes Training mit dieser Übung.</Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.tiles}>
        <Tile label="Workouts" value={String(history.workouts)} />
        {isWeight && history.bestWeight !== null ? (
          <Tile label="Bestes Gewicht" value={`${fmt(history.bestWeight)} kg`} />
        ) : (
          <Tile label="Beste Leistung" value={`${history.bestReps ?? 0} ${unit}`} />
        )}
      </View>
      <View style={styles.panel}>
        <LineChart color={ampel.good} points={series.points} unit={series.unit} />
      </View>
      {history.entries.map((entry) => (
        <View key={entry.sessionId} style={styles.panel}>
          <Text style={styles.entryTitle}>
            {dayLabel(entry.day)}  ·  {entry.name}
          </Text>
          {entry.sets.map((s) => (
            <View key={s.setIndex} style={styles.setRow}>
              <Text style={styles.setIndex}>{s.setIndex + 1}</Text>
              <Text style={styles.setValue}>
                {isWeight && s.weight !== null ? `${fmt(s.weight)} kg  ×  ${s.reps}` : `${s.reps} ${unit}`}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pillScroll: { flexGrow: 0 },
  pills: { gap: spacing.xs + 2, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  pill: {
    ...typography.caption,
    color: colors.textSubtle,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    overflow: 'hidden',
  },
  pillPrimary: { color: colors.accent, backgroundColor: colors.accentSoft, fontWeight: '600' },
  switch: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  content: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.md, paddingBottom: spacing.xxl },
  tab: { gap: spacing.md },

  images: { flexDirection: 'row', gap: spacing.sm },
  imageWrap: { flex: 1 },
  image: { width: '100%', aspectRatio: 1, borderRadius: radius.lg, backgroundColor: colors.surfaceRaised },
  imageTag: {
    position: 'absolute',
    left: spacing.sm,
    bottom: spacing.sm,
    ...typography.overline,
    color: colors.text,
    backgroundColor: 'rgba(11,11,12,0.75)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    overflow: 'hidden',
  },

  steps: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg },
  step: { flexDirection: 'row', gap: spacing.md },
  stepRail: { alignItems: 'center', width: 28 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: { color: colors.accent, fontSize: 14, fontWeight: '800' },
  stepLine: { flex: 1, width: 2, marginVertical: spacing.xs, borderRadius: 1, backgroundColor: colors.border },
  stepText: { flex: 1, ...typography.body, color: colors.text, paddingTop: 3 },
  stepTextGap: { paddingBottom: spacing.lg },

  video: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  videoText: { flex: 1, gap: 2 },
  videoTitle: { ...typography.bodyStrong, color: colors.text },

  panel: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  overline: { ...typography.overline, color: colors.textMuted },
  text: { ...typography.body, color: colors.text },
  muted: { ...typography.caption, color: colors.textMuted },
  footnote: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },

  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  tileValue: { ...typography.bodyStrong, color: colors.text },
  bodyCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface },

  entryTitle: { ...typography.caption, color: colors.textMuted },
  setRow: { flexDirection: 'row', gap: spacing.lg },
  setIndex: { color: colors.textMuted, fontSize: 15, width: 24 },
  setValue: { color: colors.text, fontSize: 15 },
});
