import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/PressableScale';
import { colors, radius, spacing } from '@/constants/theme';
import { useTodayReminders } from '@/features/reminders/useTodayReminders';
import { EMPTY_GETTING_STARTED, loadGettingStarted, openSteps, type GettingStarted } from '@/features/onboarding/gettingStarted';
import { getActiveSession } from '@/features/workout/sessionRepository';
import type { WorkoutSession } from '@/features/workout/types';

type Loaded = { active: WorkoutSession | null; start: GettingStarted };

const CHECKLIST: SymbolViewProps['name'] = { ios: 'checklist', android: 'checklist', web: 'checklist' };
const BELL: SymbolViewProps['name'] = { ios: 'bell.fill', android: 'notifications', web: 'notifications' };
const WORKOUT: SymbolViewProps['name'] = { ios: 'dumbbell.fill', android: 'fitness_center', web: 'fitness_center' };

const SIZE = 48;
// Der FAB ist 60 breit: so stehen die kleinen Buttons mittig darüber.
const CENTER_OFFSET = (60 - SIZE) / 2;

/** Ring, der sich vom Button aus ausdehnt und verblasst, solange ein Training läuft. */
function PulseRing() {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 1400 }), -1, false));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.7 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.45 }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.ring, style]} />;
}

type RoundProps = {
  icon: SymbolViewProps['name'];
  tint: string;
  badge: string;
  badgeColor: string;
  label: string;
  onPress: () => void;
  live?: boolean;
};

function RoundShortcut({ icon, tint, badge, badgeColor, label, onPress, live }: RoundProps) {
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(160)}
      layout={LinearTransition}
      style={styles.slot}>
      {live && <PulseRing />}
      <PressableScale
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        scaleTo={0.9}
        style={[styles.round, live && styles.roundLive]}>
        <SymbolView name={icon} size={22} tintColor={tint} />
      </PressableScale>
      <View pointerEvents="none" style={[styles.badge, { backgroundColor: badgeColor }]}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    </Animated.View>
  );
}

/**
 * Runde Buttons über dem Schnellaktions-Button: offene erste Schritte, offene Erinnerungen von heute
 * und das laufende Training (direkt über dem Plus).
 * Erscheinen nur, wenn es etwas zu tun gibt, und werden bei jedem Fokus neu geladen.
 */
export function FloatingShortcuts() {
  const router = useRouter();
  const db = useSQLiteContext();
  const [data, setData] = useState<Loaded>({ active: null, start: EMPTY_GETTING_STARTED });
  const [now, setNow] = useState(() => Date.now());
  const reminders = useTodayReminders();

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getActiveSession(db), loadGettingStarted(db)]).then(([active, start]) => {
        if (!alive) return;
        setData({ active, start });
        setNow(Date.now());
      });
      return () => {
        alive = false;
      };
    }, [db]),
  );

  // Die Minuten des laufenden Trainings zählen im Badge mit.
  const { active, start } = data;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [active]);

  const open = openSteps(start);
  const openReminders = reminders.due.filter((r) => !reminders.isDone(r.id)).length;
  const minutes = active ? Math.max(0, Math.floor((now - Date.parse(active.startedAt)) / 60_000)) : 0;

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      {open > 0 && (
        <RoundShortcut
          badge={String(open)}
          badgeColor={colors.accent}
          icon={CHECKLIST}
          label={`Erste Schritte, ${open} offen`}
          onPress={() => router.push('/getting-started')}
          tint={colors.accent}
        />
      )}
      {openReminders > 0 && (
        <RoundShortcut
          badge={String(openReminders)}
          badgeColor={colors.info}
          icon={BELL}
          label={`Erinnerungen heute, ${openReminders} offen`}
          onPress={() => router.push('/reminders-today')}
          tint={colors.accent}
        />
      )}
      {active && (
        <RoundShortcut
          badge={`${minutes}′`}
          badgeColor={colors.success}
          icon={WORKOUT}
          label={`Laufendes Training ${active.name} fortsetzen, seit ${minutes} Minuten`}
          live
          onPress={() => router.push({ pathname: '/workout/[id]', params: { id: String(active.id) } })}
          tint={colors.accent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end', gap: spacing.md, marginRight: CENTER_OFFSET },
  slot: { width: SIZE, height: SIZE },
  round: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  roundLive: { borderColor: colors.success },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    borderColor: colors.success,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.bg,
    elevation: 5,
  },
  badgeText: { color: colors.onAccent, fontSize: 11, fontWeight: '800' },
});
