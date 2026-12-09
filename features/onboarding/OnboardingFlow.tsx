import { useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { FadeInLeft, FadeInRight, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { toast } from '@/features/feedback/feedback';
import { AboutStep, DoneStep, GoalStep, HealthStep, RemindersStep, TrainingStep, WelcomeStep } from './OnboardingSteps';
import { bodyProblem, useOnboardingForm } from './useOnboardingForm';

const STEPS = ['welcome', 'about', 'goal', 'training', 'health', 'reminders', 'done'] as const;

type Props = {
  /** Testlauf aus dem Playbook: alles bedienbar, am Ende wird nichts gespeichert. */
  preview?: boolean;
  onClose?: () => void;
};

/** Einrichtung beim ersten Start: Schritt für Schritt, am Ende wird das komplette Setup angelegt. */
export function OnboardingFlow({ preview = false, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const form = useOnboardingForm();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const scroll = useRef<React.ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const problem = step === 'about' ? bodyProblem(form.draft) : null;

  const go = (delta: 1 | -1) => {
    setDirection(delta);
    setIndex((i) => Math.min(STEPS.length - 1, Math.max(0, i + delta)));
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  // Android-Zurück geht einen Schritt zurück statt die App zu schließen. Im Testlauf schließt es am Anfang.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index > 0) {
        setDirection(-1);
        setIndex(index - 1);
        return true;
      }
      if (!preview) return false;
      onClose?.();
      return true;
    });
    return () => sub.remove();
  }, [index, preview, onClose]);

  const finish = async () => {
    if (preview) {
      toast.info('Testlauf beendet, nichts gespeichert');
      onClose?.();
      return;
    }
    try {
      await form.finish();
      toast.success('Alles eingerichtet');
    } catch {
      toast.error('Das Einrichten ist fehlgeschlagen. Versuch es noch einmal.');
    }
  };

  const progress = useAnimatedStyle(() => ({
    width: withSpring(`${(index / (STEPS.length - 1)) * 100}%`, { damping: 20, stiffness: 180 }),
  }));

  const content = {
    welcome: <WelcomeStep />,
    about: <AboutStep form={form} />,
    goal: <GoalStep form={form} />,
    training: <TrainingStep form={form} />,
    health: <HealthStep form={form} />,
    reminders: <RemindersStep form={form} />,
    done: <DoneStep form={form} />,
  }[step];

  const canGoBack = index > 0 || preview;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityLabel={index === 0 ? 'Schließen' : 'Zurück'}
          accessibilityRole="button"
          disabled={!canGoBack}
          hitSlop={12}
          onPress={() => (index === 0 ? onClose?.() : go(-1))}
          style={[styles.back, !canGoBack && styles.hidden]}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, progress]} />
        </View>
        <Text style={styles.count}>
          {preview ? 'Test ' : ''}
          {index + 1}/{STEPS.length}
        </Text>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={120}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ref={scroll}
        style={styles.flex}>
        <Animated.View entering={(direction > 0 ? FadeInRight : FadeInLeft).duration(320)} key={step}>
          {content}
        </Animated.View>
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          {problem && <Text style={styles.problem}>{problem}</Text>}
          {last ? (
            <Button
              disabled={form.saving}
              label={form.saving ? 'Wird eingerichtet ...' : preview ? 'Testlauf beenden' : "Los geht's"}
              onPress={finish}
            />
          ) : (
            <Button disabled={Boolean(problem)} label={index === 0 ? 'Einrichtung starten' : 'Weiter'} onPress={() => go(1)} />
          )}
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 48 },
  back: { width: 32, height: 40, justifyContent: 'center' },
  backText: { color: colors.text, fontSize: 32, lineHeight: 36 },
  hidden: { opacity: 0 },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.accent },
  count: { ...typography.caption, color: colors.textMuted, minWidth: 32, textAlign: 'right' },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  footer: { padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  problem: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
});
