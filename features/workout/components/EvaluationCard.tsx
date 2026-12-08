import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ampel, colors, radius, spacing } from '@/constants/theme';
import { MODE_LABELS } from '@/features/training/constants';
import type { AmpelLevel, ExerciseEvaluation } from '../evaluate';

const LEVEL_COLOR: Record<AmpelLevel, string> = {
  good: ampel.good,
  same: ampel.same,
  bad: ampel.bad,
  neutral: ampel.neutral,
};

type Props = {
  evaluation: ExerciseEvaluation;
  applied: boolean;
  canApply: boolean;
  onApply: () => void;
};

export function EvaluationCard({ evaluation, applied, canApply, onApply }: Props) {
  const { group, level, headline, detail, isRecord, suggestion } = evaluation;
  const unit = group.mode === 'time' ? ' s' : '';

  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: LEVEL_COLOR[level] }]} />
        <View style={styles.body}>
          <Text style={styles.name}>{group.name}</Text>
          <Text style={[styles.headline, { color: LEVEL_COLOR[level] }]}>
            {headline}
            {isRecord ? '  ·  Neuer Gewichtsrekord' : ''}
          </Text>
        </View>
      </View>
      <Text style={styles.detail}>{detail}</Text>

      {suggestion && canApply && (
        <View style={styles.suggestion}>
          <Text style={styles.reason}>{suggestion.reason}</Text>
          <Text style={styles.target}>
            Vorschlag für den Plan: {suggestion.sets} x {suggestion.reps}
            {unit}
            {suggestion.weight !== null && group.mode === 'weight_reps' ? ` @ ${suggestion.weight} kg` : ''}
          </Text>
          {applied ? (
            <Text style={styles.applied}>In den Plan übernommen</Text>
          ) : (
            <Button label="In Plan übernehmen" onPress={onApply} variant="secondary" />
          )}
        </View>
      )}
      <Text style={styles.mode}>{MODE_LABELS[group.mode]}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dot: { width: 16, height: 16, borderRadius: 8 },
  body: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 17, fontWeight: '600' },
  headline: { fontSize: 14, fontWeight: '600' },
  detail: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  suggestion: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
  },
  reason: { color: colors.text, fontSize: 14, fontWeight: '600' },
  target: { color: colors.textMuted, fontSize: 13 },
  applied: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  mode: { color: colors.textMuted, fontSize: 11 },
});
