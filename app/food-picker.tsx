import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardForm } from '@/components/ui/KeyboardForm';
import { colors, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { FoodRow } from '@/features/nutrition/components/FoodRow';
import { useFoods } from '@/features/nutrition/hooks/useNutrition';

export default function FoodPickerScreen() {
  const router = useRouter();
  const { meal, day } = useLocalSearchParams<{ meal?: string; day?: string }>();
  const [query, setQuery] = useState('');
  const foods = useFoods(query);

  const footer = (
    <>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button label="Barcode" onPress={() => router.push({ pathname: '/barcode-scan', params: { meal, day } })} />
        </View>
        <View style={styles.flex}>
          <Button label="Foto-AI" onPress={() => router.push({ pathname: '/meal-photo', params: { meal, day } })} />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button
            label="Lebensmittel"
            onPress={() => router.push({ pathname: '/food-form', params: { meal, day } })}
            variant="secondary"
          />
        </View>
        <View style={styles.flex}>
          <Button label="Neues Gericht" onPress={() => router.push('/recipe-form')} variant="secondary" />
        </View>
      </View>
    </>
  );

  return (
    <KeyboardForm footer={<View style={styles.footer}>{footer}</View>}>
      <FormInput onChangeText={setQuery} placeholder="Lebensmittel suchen" value={query} />
      {foods.length === 0 && (
        <EmptyState
          body={query ? 'Lege es neu an, schätze es mit AI oder scanne den Barcode.' : 'Scanne einen Barcode oder lege ein Lebensmittel an.'}
          icon={ICONS.search}
          title={query ? 'Nichts gefunden' : 'Noch keine Lebensmittel'}
        />
      )}
      {query.trim().length > 0 && (
        <Button
          label={`"${query.trim()}" mit AI schätzen`}
          onPress={() => router.push({ pathname: '/food-form', params: { meal, day, name: query.trim() } })}
          variant="secondary"
        />
      )}
      {foods.map((food) => (
        <FoodRow
          key={food.id}
          food={food}
          onPress={() => router.push({ pathname: '/meal-add', params: { foodId: String(food.id), meal, day } })}
        />
      ))}
    </KeyboardForm>
  );
}

const styles = StyleSheet.create({
  footer: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  empty: { color: colors.textMuted, fontSize: 14 },
});
