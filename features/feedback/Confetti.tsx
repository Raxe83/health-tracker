import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { colors } from '@/constants/theme';
import { MACRO_COLORS } from '@/features/nutrition/constants';

const COLORS = [colors.accent, colors.success, MACRO_COLORS.protein, MACRO_COLORS.carbs, MACRO_COLORS.fat];
const COUNT = 16;
const DURATION = 1000;

type Piece = { angle: number; distance: number; spin: number; color: string; size: number; round: boolean };

function makePieces(): Piece[] {
  return Array.from({ length: COUNT }, (_, i) => ({
    angle: (i / COUNT) * Math.PI * 2 + Math.random() * 0.4,
    distance: 36 + Math.random() * 46,
    spin: (Math.random() - 0.5) * 720,
    color: COLORS[i % COLORS.length],
    size: 5 + Math.random() * 3,
    round: i % 3 === 0,
  }));
}

function Particle({ piece, progress }: { piece: Piece; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3,
      transform: [
        { translateX: Math.cos(piece.angle) * piece.distance * p },
        // Etwas Schwerkraft: die Teilchen fallen gegen Ende leicht nach unten.
        { translateY: Math.sin(piece.angle) * piece.distance * p + 28 * p * p },
        { rotate: `${piece.spin * p}deg` },
        { scale: 1 - p * 0.3 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.piece,
        { backgroundColor: piece.color, width: piece.size, height: piece.round ? piece.size : piece.size * 1.8, borderRadius: piece.round ? piece.size : 1.5 },
        style,
      ]}
    />
  );
}

/** Kleiner Konfetti-Ausbruch um einen Punkt, für Erfolgsmeldungen. */
export function Confetti() {
  const [pieces] = useState(makePieces);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, { duration: DURATION, easing: Easing.out(Easing.quad) }));
  }, [progress]);

  return (
    <View pointerEvents="none" style={styles.origin}>
      {pieces.map((piece, i) => (
        <Particle key={i} piece={piece} progress={progress} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  piece: { position: 'absolute' },
});
