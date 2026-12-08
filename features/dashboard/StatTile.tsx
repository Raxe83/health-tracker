import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

type Props = {
  label: string;
  value: string;
  sub?: string;
  /** Zusatzelement unter dem Wert, z. B. Punkte für das Wochenziel. */
  extra?: ReactNode;
  onPress?: () => void;
};

/** Kompakte Kennzahl-Kachel. Mit onPress antippbar. */
export function StatTile({ label, value, sub, extra, onPress }: Props) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      {extra ? <View style={styles.extra}>{extra}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
    minHeight: 110,
  },
  pressed: { opacity: 0.8 },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  value: { color: colors.text, fontSize: 28, fontWeight: '700' },
  sub: { color: colors.textMuted, fontSize: 13 },
  extra: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
});
