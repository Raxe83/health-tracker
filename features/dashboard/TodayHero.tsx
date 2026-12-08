import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/constants/theme';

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

/** Kopfzeile des Heute-Tabs: Datum, Serie aktiver Tage und Tagesgruß. */
export function TodayHero({ streak }: { streak: number }) {
  const now = new Date();
  const date = `${WEEKDAYS[now.getDay()]}, ${now.getDate()}. ${MONTHS[now.getMonth()]}`;
  const dateLabel = streak > 0 ? `${date} · ${streak} ${streak === 1 ? 'Tag' : 'Tage'} in Folge aktiv` : date;
  return (
    <View>
      <Text numberOfLines={1} style={styles.date}>{dateLabel}</Text>
      <Text numberOfLines={1} style={styles.greeting}>{greet(now.getHours())}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  date: { ...typography.caption, color: colors.textMuted },
  greeting: { ...typography.h2, color: colors.text },
});
