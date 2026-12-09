import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';

import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormInput } from '@/components/ui/FormInput';
import { colors, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { CATEGORIES, CATEGORY_LABELS } from '../constants';
import { EQUIPMENT } from '../muscles';
import { useExercises } from '../hooks/useTraining';
import type { Exercise, ExerciseCategory } from '../types';
import { ExerciseRow } from './ExerciseRow';

type Props = {
  onSelect: (exercise: Exercise) => void;
  /** Beim Ersetzen: ähnliche Übungen (gleiche Muskelgruppe, dann gleiche Kategorie) stehen oben. */
  similarTo?: Pick<Exercise, 'id' | 'muscleGroup' | 'category'>;
};

/** Die Bibliothek kann viele hundert Übungen enthalten, daher wird seitenweise angezeigt. */
const PAGE = 30;

const similarity = (e: Exercise, ref: NonNullable<Props['similarTo']>) =>
  (e.muscleGroup === ref.muscleGroup ? 2 : 0) + (e.category === ref.category ? 1 : 0);

/** Durchsuchbare, nach Kategorie filterbare Übungsliste. */
export function ExerciseList({ onSelect, similarTo }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExerciseCategory | undefined>(undefined);
  const [equipment, setEquipment] = useState<string | undefined>(undefined);
  const [shown, setShown] = useState(PAGE);
  const loaded = useExercises(query, category, equipment);
  const exercises = similarTo
    ? loaded.filter((e) => e.id !== similarTo.id).sort((a, b) => similarity(b, similarTo) - similarity(a, similarTo))
    : loaded;

  return (
    <View style={styles.wrap}>
      <FormInput
        autoCapitalize="none"
        onChangeText={(text) => {
          setQuery(text);
          setShown(PAGE);
        }}
        placeholder="Übung suchen"
        value={query}
      />
      <View style={styles.chips}>
        <Chip label="Alle" selected={category === undefined} onPress={() => { setCategory(undefined); setShown(PAGE); }} />
        {CATEGORIES.map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c]} selected={category === c} onPress={() => { setCategory(c); setShown(PAGE); }} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.chips} horizontal showsHorizontalScrollIndicator={false}>
        <Chip label="Jedes Equipment" selected={equipment === undefined} onPress={() => { setEquipment(undefined); setShown(PAGE); }} />
        {EQUIPMENT.map((e) => (
          <Chip key={e} label={e} selected={equipment === e} onPress={() => { setEquipment(e); setShown(PAGE); }} />
        ))}
      </ScrollView>
      {exercises.length === 0 ? (
        <EmptyState body="Ändere die Suche oder die Filter, oder lege eine eigene Übung an." icon={ICONS.search} title="Keine Übung gefunden" />
      ) : (
        <>
          {exercises.slice(0, shown).map((e) => (
            <ExerciseRow key={e.id} exercise={e} onPress={() => onSelect(e)} />
          ))}
          {exercises.length > shown && (
            <Button label={`Mehr anzeigen (${exercises.length - shown} weitere)`} onPress={() => setShown(shown + PAGE)} variant="secondary" />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  empty: { color: colors.textMuted, fontSize: 15 },
});
