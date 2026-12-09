import type { SymbolViewProps } from 'expo-symbols';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { IconBadge } from '@/components/ui/IconBadge';
import { PressableScale } from '@/components/ui/PressableScale';
import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';

type Props = {
  label: string;
  value: string;
  sub?: string;
  /** Farbiges Symbol links, wie die Makros im Ernährungstab. */
  icon: SymbolViewProps['name'];
  /** Zusatzelement unter dem Wert, z. B. Punkte für das Wochenziel. */
  extra?: ReactNode;
  onPress?: () => void;
};

/** Kennzahl-Zeile mit Symbol, Beschriftung, großem Wert und Pfeil, wenn sie antippbar ist. */
export function StatTile({ label, value, sub, icon, extra, onPress }: Props) {
  return (
    <PressableScale accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={styles.tile}>
      <IconBadge icon={icon} shape="square" size={44} />
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
        {extra ? <View style={styles.extra}>{extra}</View> : null}
      </View>
      {onPress ? <SymbolView name={ICONS.chevron} size={20} tintColor={colors.textMuted} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  text: { flex: 1, gap: 1 },
  label: { color: colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  value: { color: colors.text, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sub: { color: colors.textMuted, fontSize: 12 },
  extra: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
});
