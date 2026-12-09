import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, spacing, typography } from '@/constants/theme';

const STEP_MS = 2200;
const ORB = 96;

/** Läuft endlos von 0 nach 1, optional hin und zurück. */
function useLoop(duration: number, { delay = 0, reverse = false } = {}) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), -1, reverse)),
    );
    return () => cancelAnimation(progress);
  }, [progress, duration, delay, reverse]);
  return progress;
}

function Ring({ delay }: { delay: number }) {
  const t = useLoop(2000, { delay });
  const style = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - t.get()), transform: [{ scale: 1 + t.get() }] }));
  return <Animated.View style={[styles.ring, style]} />;
}

function Orb() {
  const breathe = useLoop(900, { reverse: true });
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.set(withRepeat(withTiming(360, { duration: 3200, easing: Easing.linear }), -1));
    return () => cancelAnimation(spin);
  }, [spin]);
  const coreStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + breathe.get() * 0.08 }] }));
  const orbitStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get()}deg` }] }));

  return (
    <View style={styles.orb}>
      <Ring delay={0} />
      <Ring delay={1000} />
      <Animated.View style={[styles.orbit, orbitStyle]}>
        <View style={[styles.dot, styles.dotTop]} />
        <View style={[styles.dot, styles.dotBottom]} />
      </Animated.View>
      <Animated.View style={[styles.core, coreStyle]}>
        <SymbolView name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }} size={40} tintColor={colors.onAccent} />
      </Animated.View>
    </View>
  );
}

function Shimmer({ delay, style }: { delay: number; style: StyleProp<ViewStyle> }) {
  const t = useLoop(800, { delay, reverse: true });
  const animated = useAnimatedStyle(() => ({ opacity: 0.35 + t.get() * 0.65 }));
  return <Animated.View style={[styles.bar, style, animated]} />;
}

/**
 * Vollflächige Warteansicht für jede AI-Anfrage: pulsierender Kern, Schritt-Texte, die nacheinander
 * einblenden, und Platzhalter-Zeilen. Die Schritte beschreiben, was die AI gerade tut, und bleiben am letzten stehen.
 * Wird über den ganzen Screen gelegt, z. B. per overlay-Prop von KeyboardForm.
 */
export function AiThinking({ steps }: { steps: string[] }) {
  const [step, setStep] = useState(0);
  const last = steps.length - 1;

  useEffect(() => {
    Keyboard.dismiss();
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, last)), STEP_MS);
    return () => clearInterval(timer);
  }, [last]);

  return (
    <Animated.View accessibilityLiveRegion="polite" entering={FadeIn} exiting={FadeOut} style={styles.overlay}>
      <Orb />
      <Animated.Text entering={FadeInDown.duration(300)} key={step} style={styles.step}>
        {steps[step]} ...
      </Animated.Text>
      <View style={styles.skeleton}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.row}>
            <Shimmer delay={i * 180} style={styles.thumb} />
            <View style={styles.lines}>
              <Shimmer delay={i * 180 + 90} style={styles.lineLong} />
              <Shimmer delay={i * 180 + 180} style={styles.lineShort} />
            </View>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxl,
    padding: spacing.xl,
    backgroundColor: colors.bg,
  },
  orb: { width: ORB * 2, height: ORB * 2, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: ORB,
    height: ORB,
    borderRadius: ORB / 2,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  orbit: { position: 'absolute', width: ORB + 44, height: ORB + 44, alignItems: 'center' },
  dot: { position: 'absolute', borderRadius: radius.pill, backgroundColor: colors.accent },
  dotTop: { top: 0, width: 10, height: 10 },
  dotBottom: { bottom: 0, width: 6, height: 6 },
  core: {
    width: ORB,
    height: ORB,
    borderRadius: ORB / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: { ...typography.h3, color: colors.text, textAlign: 'center' },
  skeleton: { alignSelf: 'stretch', gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  bar: { backgroundColor: colors.surfaceRaised, borderRadius: radius.sm },
  thumb: { width: 44, height: 44 },
  lines: { flex: 1, gap: spacing.sm },
  lineLong: { height: 12, width: '80%' },
  lineShort: { height: 10, width: '45%' },
});
