import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { PressableScale } from '@/components/ui/PressableScale';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { dayKey, shiftDay } from '../format';
import { useKcalByDay } from '../hooks/useNutrition';

const LETTERS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const RING = 34;
const STROKE = 3;
const CHEVRON = {
  left: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  right: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
} as const;

/** Montag der Woche, in der der Tag liegt. */
function mondayOf(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const offset = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return shiftDay(key, -offset);
}

const dayNumber = (key: string) => Number(key.split('-')[2]);

type Props = { selected: string; onSelect: (day: string) => void; goalKcal: number };

/**
 * Woche zum Durchtippen: Jeder Tag zeigt als kleiner Ring, wie viel vom Kalorienziel gegessen wurde.
 * Der gewählte Tag ist hervorgehoben. Die Pfeile wechseln zum angrenzenden Tag der Nachbarwoche:
 * zurück auf deren Sonntag, vor auf deren Montag.
 */
export function WeekStrip({ selected, onSelect, goalKcal }: Props) {
  const monday = mondayOf(selected);
  const days = LETTERS.map((_, i) => shiftDay(monday, i));
  const kcal = useKcalByDay(days[0], days[6]);
  const today = dayKey();

  const pick = (day: string) => {
    if (day === selected) return;
    Haptics.selectionAsync();
    onSelect(day);
  };

  return (
    <View style={styles.wrap}>
      <Pressable accessibilityLabel="Vorherige Woche" accessibilityRole="button" hitSlop={8} onPress={() => pick(shiftDay(monday, -1))} style={styles.chevron}>
        <SymbolView name={CHEVRON.left} size={20} tintColor={colors.textMuted} />
      </Pressable>
      {/* Neue Woche blendet weich ein, damit der Wechsel sichtbar ist. */}
      <Animated.View entering={FadeIn.duration(250)} key={monday} style={styles.days}>
        {days.map((day, i) => (
          <DayCell
            day={day}
            future={day > today}
            goal={goalKcal}
            isToday={day === today}
            kcal={kcal[day] ?? 0}
            key={day}
            letter={LETTERS[i]}
            onPress={() => pick(day)}
            selected={day === selected}
          />
        ))}
      </Animated.View>
      <Pressable accessibilityLabel="Nächste Woche" accessibilityRole="button" hitSlop={8} onPress={() => pick(shiftDay(monday, 7))} style={styles.chevron}>
        <SymbolView name={CHEVRON.right} size={20} tintColor={colors.textMuted} />
      </Pressable>
    </View>
  );
}

type CellProps = {
  day: string;
  letter: string;
  kcal: number;
  goal: number;
  selected: boolean;
  isToday: boolean;
  future: boolean;
  onPress: () => void;
};

function DayCell({ day, letter, kcal, goal, selected, isToday, future, onPress }: CellProps) {
  const r = (RING - STROKE) / 2;
  const circumference = 2 * Math.PI * r;
  const ratio = goal > 0 ? Math.min(kcal / goal, 1) : 0;
  const over = goal > 0 && kcal > goal;
  const ringColor = over ? ampel.bad : selected ? colors.onAccent : colors.accent;
  const textColor = selected ? colors.onAccent : future ? colors.textMuted : colors.text;

  return (
    <PressableScale
      accessibilityLabel={`${letter} ${dayNumber(day)}.${kcal > 0 ? `, ${Math.round(kcal)} kcal` : ''}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      scaleTo={0.92}
      style={[styles.cell, selected && styles.cellSelected]}>
      <Text style={[styles.letter, selected && styles.letterSelected]}>{letter}</Text>
      <View style={styles.ring}>
        <Svg height={RING} style={StyleSheet.absoluteFill} width={RING}>
          <Circle
            cx={RING / 2}
            cy={RING / 2}
            fill="none"
            r={r}
            stroke={selected ? 'rgba(11,11,12,0.18)' : colors.surfaceRaised}
            strokeWidth={STROKE}
          />
          {ratio > 0 && (
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              fill="none"
              origin={`${RING / 2}, ${RING / 2}`}
              r={r}
              rotation={-90}
              stroke={ringColor}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={circumference * (1 - ratio)}
              strokeLinecap="round"
              strokeWidth={STROKE}
            />
          )}
        </Svg>
        <Text style={[styles.number, { color: textColor }]}>{dayNumber(day)}</Text>
      </View>
      <View style={[styles.todayDot, isToday && (selected ? styles.todayDotSelected : styles.todayDotOn)]} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  chevron: { width: 22, height: 56, alignItems: 'center', justifyContent: 'center' },
  days: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  cell: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    borderRadius: radius.lg,
  },
  cellSelected: { backgroundColor: colors.accent },
  letter: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  letterSelected: { color: colors.onAccent },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  todayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  todayDotOn: { backgroundColor: colors.accent },
  todayDotSelected: { backgroundColor: colors.onAccent },
});
