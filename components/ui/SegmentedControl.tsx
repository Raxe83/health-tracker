import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, radius, spacing } from '@/constants/theme';

type Props<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

const PAD = 4;

/** Umschalter mit gleich breiten Segmenten, die Markierung gleitet ohne Nachwippen zum gewählten Eintrag. */
export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.indexOf(value));
  const segment = width > 0 ? (width - PAD * 2) / options.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.set(withTiming(index * segment, { duration: 220, easing: Easing.out(Easing.cubic) }));
  }, [index, segment, x]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.track}>
      {segment > 0 && <Animated.View style={[styles.indicator, { width: segment }, indicator]} />}
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={option}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync();
              onChange(option);
            }}
            style={styles.segment}>
            <Text style={[styles.label, selected && styles.labelSelected]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: PAD,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  indicator: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    borderRadius: radius.md + 2,
    backgroundColor: colors.accent,
  },
  segment: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  label: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  labelSelected: { color: colors.onAccent },
});
