import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { colors, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/features/profile/ProfileProvider';
import { ICONS } from '@/features/quick-actions/icons';

const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

function greet(hour: number): string {
  if (hour < 5) return 'Noch wach';
  if (hour < 11) return 'Guten Morgen';
  if (hour < 14) return 'Mahlzeit';
  if (hour < 18) return 'Guten Tag';
  if (hour < 22) return 'Guten Abend';
  return 'Gute Nacht';
}

/** Großer Titel des Heute-Tabs: Tagesgruß, Datum und rechts die Serie aktiver Tage als Flammen-Abzeichen. */
export function TodayHero({ streak }: { streak: number }) {
  const { profile } = useProfile();
  const now = new Date();
  const greeting = profile.name ? `${greet(now.getHours())}, ${profile.name}` : greet(now.getHours());
  const date = `${WEEKDAYS[now.getDay()]}, ${now.getDate()}. ${MONTHS[now.getMonth()]}`;

  return (
    <ScreenTitle
      action={
        streak > 0 ? (
          <View accessibilityLabel={`${streak} ${streak === 1 ? 'Tag' : 'Tage'} in Folge aktiv`} style={styles.streak}>
            <SymbolView name={ICONS.streak} size={16} tintColor={colors.accent} />
            <Text style={styles.streakText}>{streak}</Text>
          </View>
        ) : undefined
      }
      sub={date}
      title={greeting}
    />
  );
}

const styles = StyleSheet.create({
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  streakText: { color: colors.accent, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
