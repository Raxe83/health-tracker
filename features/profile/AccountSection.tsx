import { useRouter, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/constants/theme';
import { ICONS } from '@/features/quick-actions/icons';
import { latestMeasurement } from '@/features/stats/repository';
import type { Measurement } from '@/features/stats/types';
import { BodyMap } from '@/features/training/components/BodyMap';
import { useFocusLoad } from '@/hooks/useFocusLoad';
import { useProfile } from './ProfileProvider';

const LINKS: { label: string; hint: string; icon: SymbolViewProps['name']; href: Href }[] = [
  { label: 'Persönliche Daten', hint: 'Name, Geschlecht, Geburtsjahr, Größe', icon: ICONS.profile, href: '/profile' },
  { label: 'Gewicht und Maße', hint: 'Neue Messung eintragen', icon: ICONS.body, href: '/body-entry' },
  { label: 'Ernährungsziele', hint: 'Kalorien und Makros', icon: ICONS.goals, href: '/nutrition-goals' },
  { label: 'Erinnerungen', hint: 'Benachrichtigungen verwalten', icon: ICONS.reminders, href: '/reminders' },
  { label: 'Einstellungen', hint: 'Schmerz-Warnung und AI-Key', icon: ICONS.settings, href: '/settings' },
];

/** Kopf des Account-Tabs: Person auf einen Blick und alle persönlichen Einstellungen. */
export function AccountSection() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const load = useCallback(() => latestMeasurement(db, 'weight'), [db]);
  const weight = useFocusLoad<Measurement | null>(null, load);

  const facts = [
    profile.gender === 'female' ? 'Weiblich' : 'Männlich',
    profile.birthYear ? `${new Date().getFullYear() - profile.birthYear} Jahre` : null,
    profile.heightCm ? `${profile.heightCm} cm` : null,
    weight ? `${String(weight.value).replace('.', ',')} kg` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => router.push('/profile')}>
        <Card hero>
          <View style={styles.person}>
            <BodyMap height={120} primary={[]} secondary={[]} />
            <View style={styles.personText}>
              <Text style={styles.name}>{profile.name?.trim() || 'Dein Profil'}</Text>
              <Text style={styles.hint}>{facts}</Text>
            </View>
          </View>
        </Card>
      </Pressable>

      <Card dense>
        {LINKS.map((link, index) => (
          <Pressable
            key={link.label}
            accessibilityRole="button"
            onPress={() => router.push(link.href)}
            style={[styles.link, index > 0 && styles.divided]}>
            <SymbolView name={link.icon} size={22} tintColor={colors.accent} />
            <View style={styles.linkText}>
              <Text style={styles.linkLabel}>{link.label}</Text>
              <Text style={styles.hint}>{link.hint}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  personText: { flex: 1, gap: spacing.xs },
  name: { ...typography.h2, color: colors.text },
  hint: { ...typography.caption, color: colors.textMuted },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  linkText: { flex: 1, gap: 2 },
  linkLabel: { ...typography.bodyStrong, color: colors.text },
  chevron: { color: colors.textMuted, fontSize: 24 },
});
