import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { HeroCard, StatFooter } from '@/components/ui/HeroCard';
import { IconBadge } from '@/components/ui/IconBadge';
import { ProgressFill } from '@/components/ui/ProgressFill';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { symbol } from '@/features/quick-actions/icons';
import { MACRO_COLORS } from '../constants';
import type { Macros } from '../types';

const MACROS = [
  { key: 'protein', label: 'Protein', color: MACRO_COLORS.protein, icon: symbol('fish.fill', 'egg_alt') },
  { key: 'carbs', label: 'Kohlenhydrate', color: MACRO_COLORS.carbs, icon: symbol('leaf.fill', 'grain') },
  { key: 'fat', label: 'Fett', color: MACRO_COLORS.fat, icon: symbol('drop.fill', 'water_drop') },
] as const;
const FLAME = symbol('flame.fill', 'local_fire_department');

type Props = { eaten: Macros; goal: Macros };

/**
 * Kopf des Ernährungstabs: großer Kalorienring mit Verlauf und Lichtschein, in der Mitte die Restmenge,
 * daneben die drei Makros mit Symbol und Balken. Darunter gegessen, Ziel und Rest als Zahlenzeile.
 */
export function DayHero({ eaten, goal }: Props) {
  const left = Math.round(goal.kcal - eaten.kcal);
  const over = left < 0;
  const tone = over ? ampel.bad : colors.accent;

  return (
    <HeroCard glow={tone}>
      <View style={styles.top}>
        <ProgressRing color={tone} colorFrom={over ? '#FCA5A5' : '#E6FF8F'} ratio={goal.kcal > 0 ? eaten.kcal / goal.kcal : 0}>
          <SymbolView name={FLAME} size={18} tintColor={colors.accent} />
          <Text style={[styles.ringValue, over && { color: ampel.bad }]}>{Math.abs(left)}</Text>
          <Text style={styles.ringLabel}>{over ? 'kcal drüber' : 'kcal übrig'}</Text>
        </ProgressRing>
        <View style={styles.macros}>
          {MACROS.map((m) => (
            <MacroStat color={m.color} goal={goal[m.key]} icon={m.icon} key={m.key} label={m.label} value={eaten[m.key]} />
          ))}
        </View>
      </View>
      <StatFooter
        stats={[
          { label: 'Gegessen', value: String(Math.round(eaten.kcal)) },
          { label: 'Ziel', value: String(Math.round(goal.kcal)) },
          { label: over ? 'Drüber' : 'Übrig', value: String(Math.abs(left)), color: tone },
        ]}
      />
    </HeroCard>
  );
}

type StatProps = { label: string; value: number; goal: number; color: string; icon: (typeof MACROS)[number]['icon'] };

function MacroStat({ label, value, goal, color, icon }: StatProps) {
  return (
    <View style={styles.macro}>
      <IconBadge icon={icon} />
      <View style={styles.macroText}>
        <Text numberOfLines={1} style={styles.macroLabel}>
          {label}
        </Text>
        <Text style={styles.macroValue}>
          {Math.round(value)}
          <Text style={styles.macroGoal}> / {Math.round(goal)} g</Text>
        </Text>
        <View style={styles.track}>
          <ProgressFill ratio={goal > 0 ? value / goal : 0} style={[styles.fill, { backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringValue: { color: colors.text, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 36, marginTop: 2 },
  ringLabel: { color: colors.textMuted, fontSize: 12 },
  macros: { flex: 1, gap: spacing.md },
  macro: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  macroText: { flex: 1, gap: 3 },
  macroLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  macroValue: { color: colors.text, fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  macroGoal: { color: colors.textMuted, fontSize: 11, fontWeight: '500' },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { borderRadius: radius.pill },
});
