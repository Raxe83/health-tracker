import { useEffect, useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg';

import { colors } from '@/constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  /** Anteil von 0 bis 1. */
  ratio: number;
  /** Endfarbe des Verlaufs. */
  color: string;
  /** Helle Startfarbe des Verlaufs, ohne Angabe einfarbig. */
  colorFrom?: string;
  size?: number;
  stroke?: number;
  /** Inhalt in der Mitte, z. B. Symbol, große Zahl und Beschriftung. */
  children?: ReactNode;
};

/** Großer Fortschrittsring mit Farbverlauf wie der Kalorienring. Läuft bei jeder Änderung weich auf den neuen Stand. */
export function ProgressRing({ ratio, color, colorFrom, size = 140, stroke = 14, children }: Props) {
  const id = `ring${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const progress = Math.min(1, Math.max(0, ratio));

  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withTiming(progress, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [progress, shown]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - shown.get()) }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg height={size} width={size}>
        <Defs>
          <LinearGradient id={id} x1="0" x2="1" y1="0" y2="1">
            <Stop offset="0" stopColor={colorFrom ?? color} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
        </Defs>
        <G origin={`${size / 2}, ${size / 2}`} rotation={-90}>
          <Circle cx={size / 2} cy={size / 2} fill="none" r={r} stroke={colors.surfaceRaised} strokeWidth={stroke} />
          <AnimatedCircle
            animatedProps={ringProps}
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={r}
            stroke={`url(#${id})`}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeLinecap="round"
            strokeWidth={stroke}
          />
        </G>
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
