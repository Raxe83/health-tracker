import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { ampel, colors, spacing } from '@/constants/theme';
import { MACRO_COLORS } from '../constants';

const KINDS = {
  kcal: {
    title: 'Kalorien',
    unit: 'kcal',
    color: colors.accent,
    icon: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  },
  protein: {
    title: 'Protein',
    unit: 'g',
    color: MACRO_COLORS.protein,
    icon: { ios: 'fish.fill', android: 'egg_alt', web: 'egg_alt' },
  },
} satisfies Record<string, { title: string; unit: string; color: string; icon: SymbolViewProps['name'] }>;

type Props = {
  /** Bestimmt Titel, Symbol, Farbe und Einheit, damit die Ringe nicht verwechselt werden. */
  kind: keyof typeof KINDS;
  value: number;
  goal: number;
  size?: number;
};

const STROKE = 14;

/** Fortschrittsring mit Titel darüber, "Wert von Ziel" in der Mitte und der Restmenge darunter. */
export function MacroRing({ kind, value, goal, size = 168 }: Props) {
  const { title, unit, color, icon } = KINDS[kind];
  const radius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = goal > 0 ? Math.min(value / goal, 1) : 0;
  const left = Math.round(goal - value);
  // Nur bei Kalorien ist zu viel ein Warnsignal, beim Protein nicht.
  const warn = kind === 'kcal' && left < 0;
  const ringColor = warn ? ampel.bad : color;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <SymbolView name={icon} size={18} tintColor={color} />
        <Text style={[styles.title, { color }]}>{title}</Text>
      </View>
      <View style={{ width: size, height: size }}>
        <Svg height={size} width={size}>
          <G origin={`${size / 2}, ${size / 2}`} rotation={-90}>
            <Circle cx={size / 2} cy={size / 2} fill="none" r={radius} stroke={colors.surfaceRaised} strokeWidth={STROKE} />
            <Circle
              cx={size / 2}
              cy={size / 2}
              fill="none"
              r={radius}
              stroke={ringColor}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={circumference * (1 - progress)}
              strokeLinecap="round"
              strokeWidth={STROKE}
            />
          </G>
        </Svg>
        <View style={styles.center}>
          <Text style={styles.value}>{Math.round(value)}</Text>
          <Text style={styles.goal}>
            von {Math.round(goal)} {unit}
          </Text>
        </View>
      </View>
      <Text style={[styles.rest, warn && { color: ampel.bad }]}>
        {left >= 0 ? `noch ${left} ${unit}` : `${-left} ${unit} drüber`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { fontSize: 16, fontWeight: '700' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  value: { color: colors.text, fontSize: 32, fontWeight: '700' },
  goal: { color: colors.textMuted, fontSize: 12 },
  rest: { color: colors.textMuted, fontSize: 13 },
});
