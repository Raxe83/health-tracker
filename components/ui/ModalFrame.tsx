import { useCallback, useMemo, type ReactElement } from 'react';
import { PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, SlideInDown, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/constants/theme';
import { SheetHeader } from './SheetHeader';

/** Ab dieser Strecke oder Geschwindigkeit schließt das Herunterziehen das Modal. */
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 1.2;
const CLOSE_MS = 220;

type Navigation = { goBack: () => void };
type Props = { title: string; navigation: Navigation; children: ReactElement };

/**
 * Rahmen für alle Eingabe-Modals: Karte mit runden Ecken, die von unten hereinfährt.
 * Darüber bleibt die App abgedunkelt sichtbar. Schließen per X, Tippen auf den dunklen Bereich
 * oder Herunterziehen am Kopf. Die Seite darunter bleibt dabei stehen, ihr Header springt nicht.
 */
export function ModalFrame({ title, navigation, children }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const drag = useSharedValue(0);
  const closing = useSharedValue(false);

  const goBack = useCallback(() => navigation.goBack(), [navigation]);

  /** Karte nach unten hinausfahren, danach die Seite schließen. Mehrfaches Auslösen zählt nur einmal. */
  const close = useCallback(() => {
    if (closing.get()) return;
    closing.set(true);
    drag.set(
      withTiming(height, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(goBack)();
      }),
    );
  }, [closing, drag, height, goBack]);

  // Der Kopf lässt sich nach unten ziehen. Antippen von X bleibt möglich, weil erst eine Bewegung den Griff übernimmt.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => drag.set(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > DISMISS_DISTANCE || g.vy > DISMISS_VELOCITY) close();
          else drag.set(withSpring(0, { damping: 20, stiffness: 260 }));
        },
        onPanResponderTerminate: () => drag.set(withSpring(0, { damping: 20, stiffness: 260 })),
      }),
    [drag, close],
  );

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.get() }] }));
  const dimStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(drag.get() / (height * 0.6), 1) }));

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.dim, dimStyle]}>
        <Pressable accessibilityLabel="Schließen" onPress={close} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))} style={[styles.slot, { marginTop: insets.top + spacing.sm }]}>
        <Animated.View style={[styles.card, cardStyle]}>
          <View {...pan.panHandlers}>
            <SheetHeader onClose={close} title={title} />
          </View>
          <View style={styles.body}>{children}</View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

type LayoutProps = { children: ReactElement; options: { title?: string; presentation?: string }; navigation: Navigation };

/**
 * screenLayout für den obersten Stack: Jede Seite mit modalOptions (transparentModal) kommt in den ModalFrame,
 * der Titel stammt aus den Screen-Optionen. Alle anderen Seiten bleiben unverändert.
 */
export function modalScreenLayout({ children, options, navigation }: LayoutProps) {
  if (options.presentation !== 'transparentModal') return children;
  return (
    <ModalFrame navigation={navigation} title={options.title ?? ''}>
      {children}
    </ModalFrame>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  slot: { flex: 1 },
  card: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  body: { flex: 1 },
});
