import { useRouter } from 'expo-router';

import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';

/** Onboarding zum Durchklicken aus dem Playbook. Speichert nichts. */
export default function OnboardingPreviewScreen() {
  const router = useRouter();
  return <OnboardingFlow onClose={router.back} preview />;
}
