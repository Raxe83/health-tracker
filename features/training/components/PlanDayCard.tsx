import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormInput';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { WEEKDAY_LONG } from '@/features/schedule/logic';
import { relativeDay } from '@/utils/date';
import { catalogImage } from '../catalogImport';
import { describeTargets } from '../format';
import type { PlanDetailExtras } from '../hooks/usePlanDetail';
import { estimateDaySeconds, formatMinutes } from '../planEstimate';
import type { PlanDay, PlanItem } from '../types';
import { BodyMap } from './BodyMap';

type Props = {
  day: PlanDay;
  extras: PlanDetailExtras;
  /** Wochentage (0 = Montag), an denen dieser Tag eingeplant ist. */
  weekdays: number[];
  onRename: (name: string) => void;
  onDelete: () => void;
  onStart: () => void;
  onShowMuscles: () => void;
  onAddExercise: () => void;
  onEditItem: (itemId: number) => void;
  onMoveItem: (itemId: number, direction: -1 | 1) => void;
};

/** Ein Tag im Trainingsplan: Übungsliste zuklappbar, Werkzeuge erst im Bearbeiten-Modus. */
export function PlanDayCard({
  day, extras, weekdays, onRename, onDelete, onStart, onShowMuscles, onAddExercise, onEditItem, onMoveItem,
}: Props) {
  const isEmpty = day.items.length === 0;
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);

  const exercises = day.items.map((item) => extras.exerciseMap.get(item.exerciseId));
  const lastDay = extras.lastByDay.get(day.id) ?? null;

  const toggleOpen = () => {
    setOpen(!open);
    setEditing(false);
  };

  return (
    <Card>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={toggleOpen} style={styles.title}>
          <Text style={styles.name}>
            {day.name} <Text style={styles.chevron}>{open ? '▴' : '▾'}</Text>
          </Text>
          {weekdays.length > 0 && (
            <Text style={styles.planned}>Geplant: {weekdays.map((d) => WEEKDAY_LONG[d]).join(', ')}</Text>
          )}
          <Text style={styles.meta}>
            {isEmpty
              ? 'Noch keine Übungen'
              : `${day.items.length} ${day.items.length === 1 ? 'Übung' : 'Übungen'} · ${formatMinutes(estimateDaySeconds(day.items))}`}
          </Text>
          {lastDay && <Text style={styles.meta}>Zuletzt {relativeDay(lastDay)}</Text>}
        </Pressable>
        {!isEmpty && (
          <Pressable accessibilityLabel={`${day.name}: Muskeln ansehen`} accessibilityRole="button" onPress={onShowMuscles}>
            <BodyMap
              height={80}
              primary={exercises.flatMap((e) => e?.primaryMuscles ?? [])}
              secondary={exercises.flatMap((e) => e?.secondaryMuscles ?? [])}
            />
          </Pressable>
        )}
      </View>

      {open && (
        <>
          {editing && (
            <FormInput
              defaultValue={day.name}
              onEndEditing={(e) => e.nativeEvent.text.trim() && onRename(e.nativeEvent.text.trim())}
              placeholder="Name des Tages"
            />
          )}
          {day.items.map((item, index) => (
            <ItemRow
              key={item.id}
              editing={editing}
              image={exercises[index]?.images[0]}
              isFirst={index === 0}
              isLast={index === day.items.length - 1}
              item={item}
              onEdit={() => onEditItem(item.id)}
              onMove={(direction) => onMoveItem(item.id, direction)}
            />
          ))}
          {(editing || isEmpty) && <Button label="Übung hinzufügen" onPress={onAddExercise} variant="secondary" />}
          {editing && <Button label="Tag löschen" onPress={onDelete} size="sm" variant="danger" />}
          <Button
            label={editing ? 'Fertig' : 'Tag bearbeiten'}
            onPress={() => setEditing(!editing)}
            size="sm"
            variant="tertiary"
          />
        </>
      )}

      {!isEmpty && !editing && <Button icon="▶" label="Training starten" onPress={onStart} />}
    </Card>
  );
}

type ItemRowProps = {
  item: PlanItem;
  image: string | undefined;
  editing: boolean;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onMove: (direction: -1 | 1) => void;
};

function ItemRow({ item, image, editing, isFirst, isLast, onEdit, onMove }: ItemRowProps) {
  const router = useRouter();

  return (
    <View style={styles.item}>
      <Pressable
        accessibilityLabel={`${item.exerciseName}: Details`}
        onPress={() => router.push({ pathname: '/exercise-detail', params: { id: String(item.exerciseId) } })}
        style={styles.thumb}>
        {image ? (
          <Image source={{ uri: catalogImage(image) }} style={styles.image} />
        ) : (
          <SymbolView name={{ ios: 'dumbbell.fill', android: 'fitness_center', web: 'fitness_center' }} size={24} tintColor={colors.textMuted} />
        )}
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onEdit} style={styles.itemBody}>
        <Text numberOfLines={2} style={styles.itemName}>{item.exerciseName}</Text>
        <Text style={styles.meta}>{describeTargets(item.mode, item)}</Text>
      </Pressable>
      {editing && (
        <View style={styles.move}>
          <Pressable accessibilityLabel="Nach oben" disabled={isFirst} onPress={() => onMove(-1)} style={[styles.moveBtn, isFirst && styles.disabled]}>
            <Text style={styles.arrow}>↑</Text>
          </Pressable>
          <Pressable accessibilityLabel="Nach unten" disabled={isLast} onPress={() => onMove(1)} style={[styles.moveBtn, isLast && styles.disabled]}>
            <Text style={styles.arrow}>↓</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, gap: 2, minHeight: 56, justifyContent: 'center' },
  name: { ...typography.h2, color: colors.text },
  chevron: { color: colors.textMuted, fontSize: 14 },
  meta: { ...typography.caption, color: colors.textMuted },
  planned: { ...typography.caption, color: colors.accent },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: {
    width: 64,
    height: 52,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
  itemBody: { flex: 1, gap: 2, minHeight: 52, justifyContent: 'center' },
  itemName: { ...typography.bodyStrong, color: colors.text },
  move: { flexDirection: 'row' },
  moveBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrow: { color: colors.accent, fontSize: 20, fontWeight: '600' },
  disabled: { opacity: 0.25 },
});
