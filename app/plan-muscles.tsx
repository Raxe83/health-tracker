import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/ui/Chip';
import { SheetHeader } from '@/components/ui/SheetHeader';
import { ChipRow } from '@/components/ui/ChipRow';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { catalogImage } from '@/features/training/catalogImport';
import { BodyMap } from '@/features/training/components/BodyMap';
import { usePlanDetail } from '@/features/training/hooks/usePlanDetail';
import { usePlanTree } from '@/features/training/hooks/useTraining';
import { muscleBreakdown, type MuscleEntry, type MuscleExercise } from '@/features/training/muscleBreakdown';
import { muscleLabel } from '@/features/training/muscles';

const setsLabel = (n: number) => `${n} ${n === 1 ? 'Satz' : 'Sätze'}`;

/** Untermenü zum Plan: Körperansicht und alle Übungen nach Muskeln sortiert, für den ganzen Plan oder einen Tag. */
export default function PlanMusclesScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; dayId?: string }>();
  const planId = Number(params.id);
  const { tree } = usePlanTree(planId);
  const { exerciseMap } = usePlanDetail(planId);
  const [dayId, setDayId] = useState<number | null>(params.dayId ? Number(params.dayId) : null);

  if (!tree) return null;

  const days = dayId === null ? tree.days : tree.days.filter((d) => d.id === dayId);
  const { primary, secondary, unassigned } = muscleBreakdown(days.flatMap((d) => d.items), exerciseMap);

  return (
    <View style={styles.screen}>
      <SheetHeader sub={tree.plan.name} title="Muskeln" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        nestedScrollEnabled>
        {tree.days.length > 1 && (
          <ChipRow>
            <Chip label="Ganzer Plan" onPress={() => setDayId(null)} selected={dayId === null} />
            {tree.days.map((d) => (
              <Chip key={d.id} label={d.name} onPress={() => setDayId(d.id)} selected={dayId === d.id} />
            ))}
          </ChipRow>
        )}

        <BodyMap height={300} primary={primary.map((m) => m.muscle)} secondary={secondary.map((m) => m.muscle)} />

        {primary.length === 0 && secondary.length === 0 && unassigned.length === 0 && (
          <Text style={styles.empty}>Noch keine Übungen.</Text>
        )}

        <Section entries={primary} initiallyOpen title="Muskeln" />
        <Section entries={secondary} title="Hilfsmuskeln" />

        {unassigned.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ohne Muskelangabe</Text>
            <View style={styles.box}>
              {unassigned.map((row) => (
                <ExerciseLine key={row.exercise.id} row={row} />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Section({ title, entries, initiallyOpen = false }: { title: string; entries: MuscleEntry[]; initiallyOpen?: boolean }) {
  // Merkt sich nur die Muskeln, die vom Startzustand abweichen.
  const [toggled, setToggled] = useState<Set<string>>(new Set());
  if (entries.length === 0) return null;

  const toggle = (key: string) =>
    setToggled((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSets}>{setsLabel(entries.reduce((sum, e) => sum + e.sets, 0))}</Text>
      </View>
      <View style={styles.box}>
        {entries.map((entry) => {
          const open = toggled.has(entry.muscle) !== initiallyOpen;
          return (
            <View key={entry.muscle}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => toggle(entry.muscle)}
                style={styles.muscleRow}>
                <Text style={styles.muscleName}>{muscleLabel(entry.muscle)}</Text>
                <Text style={styles.muscleSets}>
                  {setsLabel(entry.sets)} {open ? '▴' : '▾'}
                </Text>
              </Pressable>
              {open && entry.exercises.map((row) => <ExerciseLine key={row.exercise.id} row={row} />)}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function ExerciseLine({ row }: { row: MuscleExercise }) {
  const router = useRouter();
  const { exercise, sets, reps } = row;
  const image = exercise.images[0];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/exercise-detail', params: { id: String(exercise.id) } })}
      style={styles.exercise}>
      <View style={styles.thumb}>
        {image ? (
          <Image source={{ uri: catalogImage(image) }} style={styles.image} />
        ) : (
          <BodyMap height={44} primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
        )}
      </View>
      <View style={styles.exerciseBody}>
        <Text style={styles.exerciseName}>{exercise.name}</Text>
        <Text style={styles.exerciseMeta}>
          {exercise.equipment} · {sets} x {reps}
          {exercise.mode === 'time' ? ' s' : ' Wdh.'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  empty: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  section: { gap: spacing.sm },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionTitle: { ...typography.h3, color: colors.text },
  sectionSets: { ...typography.h3, color: colors.textMuted },
  box: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  muscleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  muscleName: { ...typography.bodyStrong, color: colors.text },
  muscleSets: { ...typography.body, color: colors.textMuted },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  thumb: {
    width: 64,
    height: 52,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  exerciseBody: { flex: 1, gap: 2 },
  exerciseName: { ...typography.body, color: colors.text },
  exerciseMeta: { ...typography.caption, color: colors.textMuted },
});
