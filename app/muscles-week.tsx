import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetHeader } from '@/components/ui/SheetHeader';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { MuscleBar } from '@/features/progress/components/ProgressSection';
import { useProgress } from '@/features/progress/useProgress';
import { BodyMap } from '@/features/training/components/BodyMap';
import { muscleLabel } from '@/features/training/muscles';

/** Sheet vom Heute-Tab: alle Muskeln der letzten 7 Tage mit Sätzen, dazu die mitbelasteten. */
export default function MusclesWeekSheet() {
  const insets = useSafeAreaInsets();
  const data = useProgress();
  const primary = [...data.primary.entries()].sort((a, b) => b[1] - a[1]);
  const secondary = [...data.secondary.keys()].filter((key) => !data.primary.has(key));
  const maxSets = Math.max(1, ...primary.map(([, n]) => n));

  return (
    <View style={styles.screen}>
      <SheetHeader sub="Letzte 7 Tage, es zählen nur abgehakte Sätze" title="Trainierte Muskeln" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]} nestedScrollEnabled>
        <View style={styles.bodyCard}>
          <BodyMap height={260} primary={primary.map(([key]) => key)} secondary={secondary} />
        </View>

        {data.loaded && primary.length === 0 && (
          <Text style={styles.muted}>
            {data.uncounted > 0
              ? 'In deinen letzten Einheiten ist kein Satz abgehakt, darum leuchtet noch nichts.'
              : 'Noch nichts trainiert. Abgehakte Sätze lassen hier die belasteten Muskeln leuchten.'}
          </Text>
        )}

        {primary.length > 0 && (
          <View style={styles.panel}>
            <Text style={styles.overline}>Hauptmuskeln</Text>
            {primary.map(([key, sets], i) => (
              <Animated.View entering={FadeInDown.delay(40 * i).duration(240)} key={key}>
                <MuscleBar label={muscleLabel(key)} ratio={sets / maxSets} sets={sets} />
              </Animated.View>
            ))}
          </View>
        )}

        {secondary.length > 0 && (
          <View style={styles.panel}>
            <Text style={styles.overline}>Mitbelastet</Text>
            <View style={styles.pills}>
              {secondary.map((key) => (
                <Text key={key} style={styles.pill}>
                  {muscleLabel(key)}
                </Text>
              ))}
            </View>
          </View>
        )}

        {data.uncounted > 0 && (
          <Text style={styles.muted}>
            {data.uncounted === 1 ? '1 Einheit fehlt' : `${data.uncounted} Einheiten fehlen`}. Öffne sie unter Training bei Letzte
            Trainings und zähle die Sätze nach.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  bodyCard: { alignItems: 'center', padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface },
  panel: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface },
  overline: { ...typography.overline, color: colors.textMuted },
  muted: { ...typography.caption, color: colors.textMuted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  pill: {
    ...typography.caption,
    color: colors.textSubtle,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    overflow: 'hidden',
  },
});
