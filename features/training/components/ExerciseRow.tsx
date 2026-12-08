import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { CATEGORY_LABELS, MODE_LABELS } from '../constants';
import type { Exercise } from '../types';
import { BodyMap } from './BodyMap';

type Props = { exercise: Exercise; onPress: () => void };

export function ExerciseRow({ exercise, onPress }: Props) {
  const isRehab = exercise.category === 'rehab';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <BodyMap height={88} primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} />
      <View style={styles.body}>
        <Text style={styles.name}>{exercise.name}</Text>
        <Text style={styles.meta}>
          {exercise.muscleGroup}  ·  {exercise.equipment}  ·  {MODE_LABELS[exercise.mode]}
        </Text>
      </View>
      <Text style={[styles.tag, isRehab && styles.tagRehab]}>{CATEGORY_LABELS[exercise.category]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 104,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  body: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 13 },
  tag: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  tagRehab: { color: colors.accent, borderColor: colors.accent },
});
