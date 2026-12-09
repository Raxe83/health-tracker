import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { DayHero } from '@/features/nutrition/components/DayHero';
import { MealSection } from '@/features/nutrition/components/MealSection';
import { WeekStrip } from '@/features/nutrition/components/WeekStrip';
import { MEALS } from '@/features/nutrition/constants';
import { dayKey, dayLabel, sumMacros } from '@/features/nutrition/format';
import { useDayData } from '@/features/nutrition/hooks/useNutrition';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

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
      <ScreenTitle
        action={
          !isToday && (
            <Animated.View entering={FadeIn.duration(200)}>
              <PressableScale accessibilityLabel="Zurück zu heute" accessibilityRole="button" onPress={() => setDay(dayKey())} style={styles.todayButton}>
                <Text style={styles.todayText}>Heute</Text>
              </PressableScale>
            </Animated.View>
          )
        }
        sub={dateLine(day)}
        title={dayLabel(day)}
      />

      <WeekStrip goalKcal={goal.kcal} onSelect={setDay} selected={day} />

      <DayHero eaten={total} goal={goal} />

      {!goalSet && (
        <View style={styles.goalHint}>
          <Text style={styles.hint}>Das sind Standardziele. Stell deine eigenen ein, dann passen Ringe und Balken zu dir.</Text>
          <Button label="Ziele einstellen" onPress={() => router.push('/nutrition-goals')} size="sm" variant="tertiary" />
        </View>
      )}

      <Text style={styles.section}>Mahlzeiten</Text>
      {MEALS.map((m, index) => (
        <MealSection
          entries={meals.filter((e) => e.meal === m.key)}
          goalKcal={goal.kcal}
          index={index}
          key={`${day}-${m.key}`}
          label={m.label}
          meal={m.key}
          onAdd={() => router.push({ pathname: '/food-picker', params: { meal: m.key, day } })}
          onEdit={(entry) => router.push({ pathname: '/meal-add', params: { entryId: String(entry.id) } })}
          onSaveRecipe={() => router.push({ pathname: '/recipe-form', params: { fromMeal: m.key, day } })}
        />
      ))}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  todayButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  todayText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  goalHint: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTint,
  },
  hint: { ...typography.caption, color: colors.textSubtle },
  section: { ...typography.overline, color: colors.textMuted, marginTop: spacing.sm },
});
