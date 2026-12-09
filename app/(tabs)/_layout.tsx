import { NativeTabs } from 'expo-router/native-tabs';

import { colors } from '@/constants/theme';

/** Native Android-Tabbar. Jeder Tab ist ein eigener Stack und merkt sich seinen Stand. */
export default function TabLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      iconColor={{ default: colors.textMuted, selected: colors.onAccent }}
      indicatorColor={colors.accent}
      labelStyle={{ default: { color: colors.textMuted }, selected: { color: colors.text, fontWeight: '700' } }}
      labelVisibilityMode="labeled"
      rippleColor={colors.accentSoft}>
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Icon md="home" sf="house.fill" />
        <NativeTabs.Trigger.Label>Heute</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(training)">
        <NativeTabs.Trigger.Icon md="fitness_center" sf="dumbbell.fill" />
        <NativeTabs.Trigger.Label>Training</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(nutrition)">
        <NativeTabs.Trigger.Icon md="restaurant" sf="fork.knife" />
        <NativeTabs.Trigger.Label>Ernährung</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(symptoms)">
        <NativeTabs.Trigger.Icon md="monitor_heart" sf="heart.text.square" />
        <NativeTabs.Trigger.Label>Symptome</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(account)">
        <NativeTabs.Trigger.Icon md="person" sf="person.fill" />
        <NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
