import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing } from '@/constants/theme';
import { AiThinking } from '@/features/ai/AiThinking';
import { useFoodForm } from '@/features/nutrition/hooks/useFoodForm';
import { dialog, toast } from '@/features/feedback/feedback';

const THINKING = ['Lese deine Beschreibung', 'Schätze die Portion', 'Berechne Nährwerte pro 100 g'];

type Params = { id?: string; barcode?: string; meal?: string; day?: string; name?: string };

export default function FoodFormScreen() {
  const params = useLocalSearchParams<Params>();
  const form = useFoodForm({
    id: params.id ? Number(params.id) : undefined,
    barcode: params.barcode,
    meal: params.meal,
    day: params.day,
    name: params.name,
  });
  const { fields, set } = form;

  const confirmArchive = () =>
    dialog('Lebensmittel archivieren?', 'Es verschwindet aus der Suche. Geloggte Mahlzeiten bleiben erhalten.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Archivieren', style: 'destructive', onPress: async () => { await form.archive(); toast.deleted('Lebensmittel archiviert'); } },
    ]);

  if (!form.ready) return null;

  return (
    <KeyboardForm
      footer={<Button label={form.isEdit ? 'Speichern' : 'Speichern und Menge erfassen'} onPress={form.save} disabled={!form.canSave} />}
      overlay={form.estimating && <AiThinking steps={THINKING} />}>
      <Stack.Screen options={{ title: form.isEdit ? 'Lebensmittel bearbeiten' : 'Neues Lebensmittel' }} />
      <Card>
        <SectionTitle>Name</SectionTitle>
        <FormInput autoFocus={!form.isEdit} onChangeText={set('name')} placeholder="z. B. Haferflocken" value={fields.name} />
        <FormInput onChangeText={set('brand')} placeholder="Marke (optional)" value={fields.brand} />
        {form.barcode && <Text style={styles.hint}>Barcode {form.barcode}</Text>}
        <Button
          disabled={form.estimating || fields.name.trim().length === 0}
          label="Nährwerte mit AI schätzen"
          onPress={form.estimate}
          variant="secondary"
        />
        <Text style={styles.hint}>Schreib Name und Menge, z. B. Banane, 1 Stück. Dabei wird nur dieser Text an Google (Gemini) gesendet.</Text>
        {form.aiNote && (
          <Animated.Text entering={FadeIn.duration(300)} key={form.generation} style={styles.note}>
            {form.aiNote}
          </Animated.Text>
        )}
        {form.aiError && <Text style={styles.error}>{form.aiError}</Text>}
      </Card>
      {/* Nach jeder AI-Schätzung gleiten die Nährwerte neu ein, damit sichtbar ist, was sich geändert hat. */}
      <Animated.View entering={form.generation > 0 ? FadeInDown.duration(350) : undefined} key={form.generation}>
        <Card>
          <SectionTitle>Nährwerte pro 100 g</SectionTitle>
          <Field label="Kalorien (kcal)" value={fields.kcal} onChange={set('kcal')} />
          <Field label="Protein (g)" value={fields.protein} onChange={set('protein')} />
          <Field label="Kohlenhydrate (g)" value={fields.carbs} onChange={set('carbs')} />
          <Field label="Fett (g)" value={fields.fat} onChange={set('fat')} />
        </Card>
      </Animated.View>
      <Card>
        <SectionTitle>Optional</SectionTitle>
        <Field label="Ballaststoffe (g)" value={fields.fiber} onChange={set('fiber')} />
        <Field label="Zucker (g)" value={fields.sugar} onChange={set('sugar')} />
        <Field label="Salz (g)" value={fields.salt} onChange={set('salt')} />
        <Field label="Eine Portion wiegt (g)" value={fields.servingG} onChange={set('servingG')} />
        <FormInput onChangeText={set('servingLabel')} placeholder="Name der Portion, z. B. Scheibe" value={fields.servingLabel} />
      </Card>
      {form.isEdit && <Button label="Lebensmittel archivieren" onPress={confirmArchive} variant="danger" />}
    </KeyboardForm>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <FormInput keyboardType="decimal-pad" onChangeText={onChange} style={styles.input} value={value} />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13 },
  note: { color: colors.accent, fontSize: 13 },
  error: { color: colors.danger, fontSize: 13 },
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  label: { color: colors.text, fontSize: 15, flex: 1 },
  input: { width: 110, textAlign: 'right' },
});
