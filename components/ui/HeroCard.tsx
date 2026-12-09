import { useId, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors, elevation, radius, spacing } from '@/constants/theme';

type Props = {
  children: ReactNode;
  /** Farbe des Lichtscheins oben links, z. B. Akzent, Grün für Erfolg oder Rot als Warnung. */
  glow?: string;
};

/**
 * Hervorgehobene Karte im Stil des Ernährungstabs: große Rundung, kräftiger Rahmen, leichter Schatten
 * und ein farbiger Lichtschein oben links. Für die eine Hauptkennzahl eines Tabs.
 */
export function HeroCard({ children, glow = colors.accent }: Props) {
  // Jede Karte braucht eine eigene Verlaufs-ID, sonst überschreiben sich mehrere Karten auf einem Screen.
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={styles.card}>
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient cx="18%" cy="0%" id={id} r="85%">
            <Stop offset="0" stopColor={glow} stopOpacity={0.22} />
            <Stop offset="1" stopColor={glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect fill={`url(#${id})`} height="100%" width="100%" />
      </Svg>
      {children}
    </Animated.View>
  );
}

export type Stat = { label: string; value: string; color?: string };

/** Zahlenzeile am Fuß einer HeroCard: zwei bis vier Werte mit Trennstrichen, Beschriftung in Großbuchstaben. */
export function StatFooter({ stats }: { stats: Stat[] }) {
  return (
    <View style={styles.footer}>
      {stats.map((s, i) => (
        <View key={s.label} style={styles.statWrap}>
          {i > 0 && <View style={styles.divider} />}
          <View style={styles.stat}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.statValue, { color: s.color ?? colors.text }]}>
              {s.value}
            </Text>
            <Text numberOfLines={1} style={styles.statLabel}>
              {s.label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.lg,
    overflow: 'hidden',
    ...elevation.low,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statWrap: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 2 },
  statValue: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  divider: { width: 1, height: 28, backgroundColor: colors.border },
});
