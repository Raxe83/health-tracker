import { TabScreen } from '@/components/TabScreen';
import { SectionTitle } from '@/components/ui/Card';
import { BackupCard } from '@/features/backup/BackupCard';
import { AccountSection } from '@/features/profile/AccountSection';
import { HistorySections } from '@/features/stats/components/HistorySections';

export default function AccountScreen() {
  return (
    <TabScreen tab="account">
      <AccountSection />
      <BackupCard />
      <SectionTitle>Dein Verlauf</SectionTitle>
      <HistorySections />
    </TabScreen>
  );
}
