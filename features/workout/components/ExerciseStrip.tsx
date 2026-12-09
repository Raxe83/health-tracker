import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, type ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';


import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import type { ExerciseGroup } from '../types';

type Props = {
  groups: ExerciseGroup[];
  /** Erstes Bild je Übung (nach Übungs-ID), füllt die Kachel. */
  images: Record<number, string>;
  selected: number;
  onSelect: (index: number) => void;
  /** Gedrückt halten öffnet die Reihenfolge. */
  onLongPress?: () => void;
  /** Letzte Kachel mit Plus: eine weitere Übung hinzufügen. */
  onAdd: () => void;
};

const TILE_WIDTH = 156;
const TILE_HEIGHT = 116;

/**
 * Übungsleiste: jede Übung als Kachel mit ihrem Bild als Hintergrund, Name und Fortschritt darüber.
 * Die gewählte Übung hat einen Akzentrahmen. Wechselt die Auswahl (auch automatisch), rollt die Leiste mit.
 */
export function ExerciseStrip({ groups, images, selected, onSelect, onLongPress, onAdd }: Props) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    scroll.current?.scrollTo({ x: Math.max(0, selected * (TILE_WIDTH + spacing.sm) - TILE_WIDTH / 2), animated: true });
  }, [selected]);

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}>
      {groups.map((group, index) => {
        const planned = group.sets.filter((s) => !s.skipped);
        const done = planned.filter((s) => s.done).length;
        const skippedAll = planned.length === 0;
        const complete = !skippedAll && done === planned.length;
        const isSelected = index === selected;
        const image = images[group.exerciseId];
        return (
          <Pressable
            accessibilityLabel={skippedAll ? `${group.name}, übersprungen` : `${group.name}, ${done} von ${planned.length} Sätzen`}
            accessibilityState={{ selected: isSelected }}
            key={group.sets[0].itemOrder}
            onLongPress={onLongPress}
            onPress={() => onSelect(index)}
            style={[styles.tile, isSelected && styles.tileSelected, (complete || skippedAll) && !isSelected && styles.tileFaded]}>
            {image ? <Image resizeMode="cover" source={{ uri: image }} style={StyleSheet.absoluteFill} /> : null}
            <View style={[StyleSheet.absoluteFill, image ? styles.shade : null]} />
            <Text numberOfLines={2} style={styles.name}>
              {group.name}
            </Text>
            <View
              style={[
                styles.badge,
                complete && styles.badgeDone,
                skippedAll && styles.badgeSkipped,
                isSelected && !complete && styles.badgeSelected,
              ]}>
              <Text style={[styles.badgeText, (complete || (isSelected && !skippedAll)) && styles.badgeTextOn]}>
                {skippedAll ? 'Übersprungen' : complete ? '✓ Fertig' : `${done}/${planned.length}`}
              </Text>
            </View>
          </Pressable>
        );
      })}
      <Pressable accessibilityLabel="Übung hinzufügen" accessibilityRole="button" onPress={onAdd} style={styles.add}>
        <SymbolView name={ICONS.plus} size={30} tintColor={colors.accent} />
        <Text style={styles.addLabel}>Übung</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0 },
  content: { gap: spacing.sm, paddingVertical: 2 },
  tile: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceRaised,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  add: {
    width: 84,
    height: TILE_HEIGHT,
    borderRadius: radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addLabel: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  tileSelected: { borderColor: colors.accent },
  tileFaded: { opacity: 0.55 },
  shade: { backgroundColor: 'rgba(0,0,0,0.55)' },
  name: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', lineHeight: 18 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  badgeSelected: { backgroundColor: colors.accent },
  badgeDone: { backgroundColor: colors.success },
  badgeSkipped: { backgroundColor: 'rgba(0,0,0,0.6)' },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  badgeTextOn: { color: colors.onAccent },
});
