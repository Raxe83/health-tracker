import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { MacroBar } from '@/features/nutrition/components/MacroBar';
import { MacroRing } from '@/features/nutrition/components/MacroRing';
import { MealSection } from '@/features/nutrition/components/MealSection';
import { MACRO_COLORS, MEALS } from '@/features/nutrition/constants';
import { dayKey, dayLabel, shiftDay, sumMacros } from '@/features/nutrition/format';
import { useDayData } from '@/features/nutrition/hooks/useNutrition';

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

function dateLine(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${WEEKDAYS[date.getDay()]}, ${d}. ${MONTHS[m - 1]}`;
}

export default function NutritionScreen() {
  const router = useRouter();
  const [day, setDay] = useState(dayKey());
  const { meals, goal, goalSet } = useDayData(day);
  const total = sumMacros(meals);
  const isToday = day === dayKey();

  return (
    <TabScreen tab="nutrition">
      <View style={styles.dayNav}>
        <Pressable
          accessibilityLabel="Vorheriger Tag"
          accessibilityRole="button"
          onPress={() => setDay(shiftDay(day, -1))}
          style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}>
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Zurück zu heute"
          accessibilityRole="button"
          disabled={isToday}
          onPress={() => setDay(dayKey())}
          style={styles.dayWrap}>
          <Text style={styles.dayText}>{dayLabel(day)}</Text>
          <Text style={styles.dateText}>{dateLine(day)}</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Nächster Tag"
          accessibilityRole="button"
          onPress={() => setDay(shiftDay(day, 1))}
          style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}>
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>

      <Card>
        <View style={styles.ringWrap}>
          <MacroRing goal={goal.kcal} kind="kcal" value={total.kcal} />
        </View>
        <MacroBar color={MACRO_COLORS.protein} goal={goal.protein} label="Protein" value={total.protein} />
        <MacroBar color={MACRO_COLORS.carbs} goal={goal.carbs} label="Kohlenhydrate" value={total.carbs} />
        <MacroBar color={MACRO_COLORS.fat} goal={goal.fat} label="Fett" value={total.fat} />
        {!goalSet && (
          <>
            <Text style={styles.hint}>Das sind Standardziele. Deine eigenen findest du auch im Account-Tab.</Text>
            <Button label="Ziele einstellen" onPress={() => router.push('/nutrition-goals')} size="sm" variant="tertiary" />
          </>
        )}
      </Card>

      {MEALS.map((m) => (
        <MealSection
          key={m.key}
          entries={meals.filter((e) => e.meal === m.key)}
          label={m.label}
          onAdd={() => router.push({ pathname: '/food-picker', params: { meal: m.key, day } })}
          onSaveRecipe={() => router.push({ pathname: '/recipe-form', params: { fromMeal: m.key, day } })}
          onEdit={(entry) => router.push({ pathname: '/meal-add', params: { entryId: String(entry.id) } })}
        />
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  dayNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  arrow: {
    width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  arrowPressed: { backgroundColor: colors.surfaceRaised },
  arrowText: { color: colors.accent, fontSize: 28, lineHeight: 32, marginTop: -2 },
  // Tagesblock mittig: oben große Beschriftung (Heute / Gestern / Wochentag), darunter konkretes Datum.
  dayWrap: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm },
  dayText: { ...typography.h2, color: colors.text },
  dateText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  ringWrap: { alignItems: 'center', paddingVertical: spacing.sm },
  hint: { ...typography.caption, color: colors.textMuted },
});
