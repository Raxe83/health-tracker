import { useRouter, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { HeroCard, StatFooter } from '@/components/ui/HeroCard';
import { IconBadge } from '@/components/ui/IconBadge';
import { PressableScale } from '@/components/ui/PressableScale';
import { colors, spacing } from '@/constants/theme';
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

/**
 * Kopf des Account-Tabs im Stil des Ernährungstabs: Hero mit Körperkarte, Name und Kennzahlen,
 * darunter alle persönlichen Einstellungen mit farbigen Icons.
 */
export function AccountSection() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const load = useCallback(() => latestMeasurement(db, 'weight'), [db]);
  const weight = useFocusLoad<Measurement | null>(null, load);
  const age = profile.birthYear ? new Date().getFullYear() - profile.birthYear : null;

  return (
    <>
      <PressableScale accessibilityRole="button" onPress={() => router.push('/profile')}>
        <HeroCard>
          <View style={styles.person}>
            <BodyMap height={120} primary={[]} secondary={[]} />
            <View style={styles.personText}>
              <Text style={styles.overline}>{profile.gender === 'female' ? 'Weiblich' : 'Männlich'}</Text>
              <Text numberOfLines={2} style={styles.name}>
                {profile.name?.trim() || 'Dein Profil'}
              </Text>
              <View style={styles.edit}>
                <Text style={styles.editText}>Profil bearbeiten</Text>
                <SymbolView name={ICONS.chevron} size={16} tintColor={colors.accent} />
              </View>
            </View>
          </View>
          <StatFooter
            stats={[
              { label: 'Alter', value: age === null ? '-' : `${age} J.` },
              { label: 'Größe', value: profile.heightCm ? `${profile.heightCm} cm` : '-' },
              { label: 'Gewicht', value: weight ? `${String(weight.value).replace('.', ',')} kg` : '-', color: weight ? colors.info : undefined },
            ]}
          />
        </HeroCard>
      </PressableScale>

      <Card dense>
        {LINKS.map((link, index) => (
          <Pressable
            key={link.label}
            accessibilityRole="button"
            onPress={() => router.push(link.href)}
            style={({ pressed }) => [styles.link, index > 0 && styles.divided, pressed && styles.pressed]}>
            <IconBadge icon={link.icon} shape="square" size={38} />
            <View style={styles.linkText}>
              <Text style={styles.linkLabel}>{link.label}</Text>
              <Text style={styles.hint}>{link.hint}</Text>
            </View>
            <SymbolView name={ICONS.chevron} size={20} tintColor={colors.textMuted} />
          </Pressable>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  personText: { flex: 1, gap: 2, alignItems: 'flex-start' },
  overline: { color: colors.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  name: { color: colors.text, fontSize: 26, fontWeight: '800' },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: spacing.xs },
  editText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 60 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  pressed: { opacity: 0.7 },
  linkText: { flex: 1, gap: 2 },
  linkLabel: { color: colors.text, fontSize: 15, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: 12 },
});
