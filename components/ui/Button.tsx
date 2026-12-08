import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'danger';
type Size = 'md' | 'sm';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  /** Vorangestelltes Symbol (Unicode), z. B. '+', '↻' oder '✓'. */
  icon?: string;
  disabled?: boolean;
};

/**
 * Button in vier Varianten und zwei Größen.
 * - primary: akzentgelber Vollton für die wichtigste Aktion.
 * - secondary: dezent gefüllt mit sichtbarem Rand für Nebenaktionen.
 * - tertiary: transparent mit akzentfarbenem Text für Inline-Links.
 * - danger: roter Rahmen, transparent, für Lösch-Bestätigungen.
 */
export function Button({ label, onPress, variant = 'primary', size = 'md', icon, disabled }: Props) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' && styles.sizeSm,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      {icon ? <Text style={[styles.icon, styles[`${variant}Text` as const]]}>{icon}</Text> : null}
      <Text style={[styles.label, size === 'sm' && styles.labelSm, styles[`${variant}Text` as const]]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sizeSm: { minHeight: 40, paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  tertiary: { backgroundColor: 'transparent', paddingHorizontal: spacing.md },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.danger },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  label: { ...typography.bodyStrong, fontSize: 16 },
  labelSm: { fontSize: 14 },
  icon: { fontSize: 16, fontWeight: '700' },
  primaryText: { color: colors.onAccent },
  secondaryText: { color: colors.text },
  tertiaryText: { color: colors.accent },
  dangerText: { color: colors.danger },
});
