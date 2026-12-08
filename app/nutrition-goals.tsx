import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { NumberField } from '@/components/ui/NumberField';
import { colors, spacing } from '@/constants/theme';
import { ACTIVITY_LEVELS, GOAL_KINDS } from '@/features/nutrition/constants';
import { useGoalForm } from '@/features/nutrition/hooks/useGoalForm';

export default function NutritionGoalsScreen() {
  const form = useGoalForm();
  if (!form.ready || !form.goal) return null;
  const { profile, goal } = form;

  return (
    <KeyboardForm footer={<Button label="Ziele speichern" onPress={form.save} />}>
      <Card>
        <SectionTitle>Dein Ziel</SectionTitle>
        <View style={styles.chips}>
          {GOAL_KINDS.map((g) => (
            <Chip key={g.key} label={g.label} onPress={() => form.setKind(g.key)} selected={profile.goal === g.key} />
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle>Rechner (Richtwert)</SectionTitle>
        <View style={styles.chips}>
          <Chip label="Männlich" onPress={() => form.setSex('m')} selected={profile.sex === 'm'} />
          <Chip label="Weiblich" onPress={() => form.setSex('f')} selected={profile.sex === 'f'} />
        </View>
        <NumberField decimal label="Gewicht" min={30} onChange={(v) => form.patch({ weightKg: v ?? profile.weightKg })} step={0.5} unit="kg" value={profile.weightKg} />
        <NumberField label="Größe" min={120} onChange={(v) => form.patch({ heightCm: v ?? profile.heightCm })} unit="cm" value={profile.heightCm} />
        <NumberField label="Alter" min={14} onChange={(v) => form.patch({ age: v ?? profile.age })} unit="Jahre" value={profile.age} />
        <View style={styles.column}>
          {ACTIVITY_LEVELS.map((a) => (
            <Chip key={a.factor} label={a.label} onPress={() => form.patch({ activity: a.factor })} selected={profile.activity === a.factor} />
          ))}
        </View>
        <Button label="Ziele berechnen" onPress={form.calculate} variant="secondary" />
        <Text style={styles.hint}>Orientierung nach Mifflin-St Jeor, kein Ersatz für Beratung. Du kannst die Werte unten anpassen.</Text>
      </Card>

      <Card>
        <SectionTitle>Tagesziele</SectionTitle>
        <NumberField label="Kalorien" min={500} onChange={(v) => form.patchGoal({ kcal: v ?? goal.kcal })} step={50} unit="kcal" value={goal.kcal} />
        <NumberField label="Protein" onChange={(v) => form.patchGoal({ protein: v ?? goal.protein })} step={5} unit="g" value={goal.protein} />
        <NumberField label="Kohlenhydrate" onChange={(v) => form.patchGoal({ carbs: v ?? goal.carbs })} step={5} unit="g" value={goal.carbs} />
        <NumberField label="Fett" onChange={(v) => form.patchGoal({ fat: v ?? goal.fat })} step={5} unit="g" value={goal.fat} />
      </Card>
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  column: { gap: spacing.sm },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
