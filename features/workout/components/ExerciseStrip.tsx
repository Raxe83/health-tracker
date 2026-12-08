import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { ampel, colors, radius, spacing } from '@/constants/theme';
import type { ExerciseGroup } from '../types';

type Props = {
  groups: ExerciseGroup[];
  selected: number;
  onSelect: (index: number) => void;
};

/** Übungsleiste: zeigt alle Übungen der Einheit mit Fortschritt, die gewählte ist hervorgehoben. */
export function ExerciseStrip({ groups, selected, onSelect }: Props) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}>
      {groups.map((group, index) => {
        const planned = group.sets.filter((s) => !s.skipped);
        const done = planned.filter((s) => s.done).length;
        const skippedAll = planned.length === 0;
        const complete = !skippedAll && done === planned.length;
        const isSelected = index === selected;
        return (
          <Pressable
            accessibilityLabel={skippedAll ? `${group.name}, übersprungen` : `${group.name}, ${done} von ${planned.length} Sätzen`}
            accessibilityState={{ selected: isSelected }}
            key={group.sets[0].itemOrder}
            onPress={() => onSelect(index)}
            style={[
              styles.tile,
              isSelected && styles.tileSelected,
              complete && !isSelected && styles.tileDone,
              skippedAll && !isSelected && styles.tileSkipped,
            ]}>
            <Text numberOfLines={2} style={[styles.name, isSelected && styles.nameSelected]}>
              {group.name}
            </Text>
            <Text style={[styles.progress, complete && styles.progressDone, isSelected && styles.nameSelected]}>
              {skippedAll ? 'Übersprungen' : complete ? 'Fertig' : `${done}/${planned.length}`}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0 },
  content: { gap: spacing.sm, paddingVertical: spacing.xs },
  tile: {
    width: 116,
    minHeight: 68,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  tileSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  tileDone: { borderColor: ampel.good },
  tileSkipped: { borderColor: ampel.same, opacity: 0.7 },
  name: { color: colors.text, fontSize: 13, fontWeight: '600' },
  nameSelected: { color: colors.onAccent },
  progress: { color: colors.textMuted, fontSize: 12 },
  progressDone: { color: ampel.good },
});
