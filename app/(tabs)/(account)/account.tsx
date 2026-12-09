import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { TabScreen } from '@/components/TabScreen';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/constants/theme';
import { BackupCard } from '@/features/backup/BackupCard';
import { dialog } from '@/features/feedback/feedback';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { AccountSection } from '@/features/profile/AccountSection';
import { UpdateCard } from '@/features/updates/UpdateCard';
import { HistorySections } from '@/features/stats/components/HistorySections';

export default function AccountScreen() {
  const router = useRouter();
  const { restart } = useOnboarding();

  const confirmRestart = () =>
    dialog(
      'Einrichtung neu starten?',
      'Deine Daten bleiben erhalten. Profil, Tagesziel und Wochenplan werden mit den neuen Angaben überschrieben, gewählte Symptome und Erinnerungen kommen dazu.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Neu starten', onPress: restart },
      ],
    );

  return (
    <TabScreen tab="account">
      <AccountSection />
      <BackupCard />
      <UpdateCard />
      <Text style={styles.section}>Dein Verlauf</Text>
      <HistorySections />
      <Button label="Einrichtung erneut durchlaufen" onPress={confirmRestart} size="sm" variant="tertiary" />
      {__DEV__ && <Button label="Playbook (Testumgebung)" onPress={() => router.push('/playbook')} size="sm" variant="tertiary" />}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  section: { ...typography.overline, color: colors.textMuted, marginTop: spacing.sm },
});
