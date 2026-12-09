import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { useCallback, useLayoutEffect, useMemo } from 'react';
import { Image, PanResponder, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { colors, radius, spacing } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';

const ROW_HEIGHT = 56;
const GAP = spacing.sm;
const STEP = ROW_HEIGHT + GAP;

export type SortItem = {
  key: string | number;
  name: string;
  meta: string;
  image?: string;
  /** Nur diese Zeilen lassen sich ziehen, die anderen rücken zur Seite. */
  draggable?: boolean;
  /** Hebt die Zeile mit Akzentfarbe hervor, z. B. die Übung, die gerade hinzukommt. */
  highlight?: boolean;
};

type Props = {
  items: SortItem[];
  /** Zeile von Position from nach Position to gezogen. */
  onMove: (from: number, to: number) => void;
  /** Gezogen wird nur am Griff rechts. Nötig in scrollenden Seiten, damit Scrollen und Ziehen sich nicht stören. */
  handleOnly?: boolean;
};

/**
 * Liste zum Umsortieren per Drag and Drop. Die anderen Zeilen rücken beim Ziehen zur Seite,
 * beim Loslassen wird onMove mit der neuen Stelle aufgerufen.
 */
export function SortableList({ items, onMove, handleOnly }: Props) {
  const dragging = useSharedValue(-1);
  const dragY = useSharedValue(0);

  // Nach dem Umsortieren stehen die Zeilen schon an ihrem neuen Platz: Verschiebung zurücksetzen.
  // Nur die Reihenfolge der Schlüssel zählt, ein bloßes Neurendern mitten im Ziehen darf nichts zurücksetzen.
  const order = items.map((i) => i.key).join('|');
  useLayoutEffect(() => {
    dragging.set(-1);
    dragY.set(0);
  }, [order, dragging, dragY]);

  const drop = useCallback(
    (from: number, to: number) => {
      if (from === to) {
        dragging.set(-1);
        dragY.set(0);
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onMove(from, to);
    },
    [dragging, dragY, onMove],
  );

  return (
    <View style={[styles.list, { height: items.length * STEP - GAP }]}>
      {items.map((item, index) => (
        <Row
          key={item.key}
          count={items.length}
          dragY={dragY}
          dragging={dragging}
          handleOnly={handleOnly}
          index={index}
          item={item}
          onDrop={drop}
        />
      ))}
    </View>
  );
}

type RowProps = {
  item: SortItem;
  index: number;
  count: number;
  handleOnly?: boolean;
  dragging: SharedValue<number>;
  dragY: SharedValue<number>;
  onDrop: (from: number, to: number) => void;
};

function Row({ item, index, count, handleOnly, dragging, dragY, onDrop }: RowProps) {
  const draggable = item.draggable !== false;

  const responder = useMemo(() => {
    const targetOf = (dy: number) => Math.min(count - 1, Math.max(0, Math.round(index + dy / STEP)));
    return PanResponder.create({
      onStartShouldSetPanResponder: () => draggable,
      onMoveShouldSetPanResponder: () => draggable,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        dragY.set(0);
        dragging.set(index);
      },
      onPanResponderMove: (_, g) => dragY.set(g.dy),
      onPanResponderRelease: (_, g) => onDrop(index, targetOf(g.dy)),
      onPanResponderTerminate: (_, g) => onDrop(index, targetOf(g.dy)),
    });
  }, [count, index, draggable, dragging, dragY, onDrop]);

  const style = useAnimatedStyle(() => {
    const from = dragging.get();
    const base = index * STEP;
    if (from < 0) return { top: base, zIndex: 0, transform: [{ translateY: 0 }, { scale: 1 }] };
    if (from === index) return { top: base, zIndex: 10, transform: [{ translateY: dragY.get() }, { scale: 1.03 }] };
    const target = Math.min(count - 1, Math.max(0, Math.round(from + dragY.get() / STEP)));
    let shift = 0;
    if (from < index && index <= target) shift = -STEP;
    else if (target <= index && index < from) shift = STEP;
    return { top: base, zIndex: 0, transform: [{ translateY: withTiming(shift, { duration: 140 }) }, { scale: 1 }] };
  });

  const borderStyle = useAnimatedStyle(() => ({
    borderColor: dragging.get() === index || item.highlight ? colors.accent : colors.border,
  }));

  const grip = <SymbolView name={ICONS.drag} size={22} tintColor={draggable ? colors.accent : colors.textMuted} />;

  return (
    <Animated.View
      {...(handleOnly ? {} : responder.panHandlers)}
      accessibilityHint={draggable ? 'Halten und ziehen, um die Reihenfolge zu ändern' : undefined}
      accessibilityLabel={`${index + 1}. ${item.name}`}
      style={[styles.row, item.highlight && styles.rowHighlight, style, borderStyle]}>
      <Text style={styles.position}>{index + 1}</Text>
      <View style={styles.thumb}>
        {item.image ? (
          <Image resizeMode="cover" source={{ uri: item.image }} style={styles.image} />
        ) : (
          <SymbolView name={ICONS.exercise} size={18} tintColor={colors.textMuted} />
        )}
      </View>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {item.name}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {item.meta}
        </Text>
      </View>
      {handleOnly && draggable ? (
        <View {...responder.panHandlers} style={styles.handle}>
          {grip}
        </View>
      ) : (
        draggable && grip
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  list: { position: 'relative' },
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.sm,
    paddingRight: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: colors.surfaceRaised,
  },
  rowHighlight: { backgroundColor: colors.accentSoft },
  position: { width: 18, color: colors.textMuted, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  text: { flex: 1, gap: 1 },
  name: { color: colors.text, fontSize: 14, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 11 },
  // Großer Griff: breit genug zum Treffen, ohne dass die Zeile selbst Touches schluckt.
  handle: { width: 52, height: ROW_HEIGHT, marginRight: -spacing.sm, alignItems: 'center', justifyContent: 'center' },
});
