import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { colors, spacing } from '@/constants/theme';
import { useExerciseImages } from '@/features/training/hooks/useExerciseImages';
import { SortableList, type SortItem } from '@/features/workout/components/SortableList';
import { groupSets } from '@/features/workout/evaluate';
import { moveExercise } from '@/features/workout/exerciseActions';
import { getSessionDetail } from '@/features/workout/sessionRepository';
import type { ExerciseGroup } from '@/features/workout/types';

/**
 * Reihenfolge der Übungen im laufenden Training per Drag and Drop ändern, z. B. das Aufwärmen nach vorne.
 * Jede Änderung wird sofort gespeichert. Der Plan selbst bleibt unverändert.
 */
export default function WorkoutOrderScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const id = Number(sessionId);
  const [groups, setGroups] = useState<ExerciseGroup[]>([]);
  const images = useExerciseImages(groups.map((g) => g.exerciseId));

  useEffect(() => {
    let active = true;
    getSessionDetail(db, id).then((detail) => {
      if (active && detail) setGroups(groupSets(detail.sets));
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const items: SortItem[] = groups.map((g) => {
    const planned = g.sets.filter((s) => !s.skipped);
    const done = planned.filter((s) => s.done).length;
    return {
      key: g.sets[0].id,
      name: g.name,
      image: images[g.exerciseId],
      meta: planned.length === 0 ? 'Übersprungen' : `${done} von ${planned.length} Sätzen`,
    };
  });

  const move = useCallback(
    (from: number, to: number) => {
      const moved = groups[from];
      if (!moved) return;
      // Sofort umsortiert anzeigen, danach speichern und mit den neuen Positionen neu laden.
      const next = [...groups];
      next.splice(from, 1);
      next.splice(to, 0, moved);
      setGroups(next);
      (async () => {
        await moveExercise(db, id, moved.sets[0].itemOrder, to);
        const detail = await getSessionDetail(db, id);
        if (detail) setGroups(groupSets(detail.sets));
      })();
    },
    [db, id, groups],
  );

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Text style={styles.hint}>Übung antippen, halten und an die neue Stelle ziehen.</Text>
        <SortableList items={items} onMove={move} />
      </View>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button label="Fertig" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, padding: spacing.lg, gap: spacing.md },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
});
