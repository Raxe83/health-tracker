import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

type Props = {
  /** Anteil von 0 bis 1. */
  ratio: number;
  style?: StyleProp<ViewStyle>;
};

/** Füllung eines Fortschrittsbalkens, die beim Erscheinen und bei jeder Änderung weich nachläuft. */
export function ProgressFill({ ratio, style }: Props) {
  const width = useSharedValue(0);

  useEffect(() => {
    width.set(withTiming(Math.min(1, Math.max(0, ratio)), { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [ratio, width]);

  const animated = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  return <Animated.View style={[{ height: '100%' }, style, animated]} />;
}
