import * as Haptics from 'expo-haptics';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { PressableScale } from './PressableScale';

type Props = {
  title: string;
  sub?: string;
  icon?: SymbolViewProps['name'];
  selected: boolean;
  onPress: () => void;
  /** Schmale Kachel für zwei oder drei nebeneinander. */
  compact?: boolean;
};

/** Große, gut treffbare Auswahl-Kachel mit Symbol, Titel und Erklärung. */
export function SelectCard({ title, sub, icon, selected, onPress, compact }: Props) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={[styles.card, compact && styles.compact, selected && styles.selected]}>
      {icon ? (
        <View style={[styles.icon, selected && styles.iconOn]}>
          <SymbolView name={icon} size={22} tintColor={selected ? colors.onAccent : colors.textMuted} />
        </View>
      ) : null}
      <View style={compact ? styles.textCompact : styles.text}>
        <Text style={[styles.title, compact && styles.center]}>{title}</Text>
        {sub ? <Text style={[styles.sub, compact && styles.center]}>{sub}</Text> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  compact: { flex: 1, flexDirection: 'column', justifyContent: 'center', paddingVertical: spacing.lg },
  selected: { borderColor: colors.accent, backgroundColor: colors.surfaceTint },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  iconOn: { backgroundColor: colors.accent },
  text: { flex: 1, gap: 2 },
  textCompact: { gap: 2, alignItems: 'center' },
  title: { ...typography.bodyStrong, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted },
  center: { textAlign: 'center' },
});
