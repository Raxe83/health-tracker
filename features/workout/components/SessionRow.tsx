import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, spacing, typography } from '@/constants/theme';
import { formatDay } from '@/utils/date';
import { durationMinutes } from '../format';
import type { WorkoutSession } from '../types';

const FEELINGS = ['Schlecht', 'Mäßig', 'Okay', 'Gut', 'Super'];

type Props = { session: WorkoutSession; onPress: () => void };

/** Zurückhaltende Listenzeile: Name links, Datum und Dauer rechts, ohne Kasten. */
export function SessionRow({ session, onPress }: Props) {
  const minutes = durationMinutes(session.startedAt, session.endedAt);
  const meta = [
    formatDay(session.startedAt),
    minutes ? `${minutes} min` : null,
    session.feeling ? FEELINGS[session.feeling - 1] : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text numberOfLines={1} style={styles.name}>{session.name}</Text>
      <Text style={styles.meta}>{meta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  name: { ...typography.caption, flex: 1, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted },
});
