import Animated, { useAnimatedProps } from 'react-native-reanimated';
import { Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { useFill } from './macros';

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = { d: string; length: number; color: string; ratio: number; stroke: number; delay?: number };

/** Grauer Bogen als Spur, darüber der farbige Anteil, der vom Anfang des Pfads her weich vollläuft. */
export function ProgressArc({ d, length, color, ratio, stroke, delay = 0 }: Props) {
  const shown = useFill(ratio, delay);
  const animated = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - shown.value) }));
  return (
    <>
      <Path d={d} fill="none" stroke={colors.surfaceRaised} strokeLinecap="round" strokeWidth={stroke} />
      <AnimatedPath
        animatedProps={animated}
        d={d}
        fill="none"
        stroke={color}
        strokeDasharray={`${length} ${length}`}
        strokeLinecap="round"
        strokeWidth={stroke}
      />
    </>
  );
}
