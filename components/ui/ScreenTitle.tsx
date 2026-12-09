import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colors, spacing, typography } from '@/constants/theme';

type Props = {
  title: string;
  /** Zeile darunter, z. B. das Datum. */
  sub?: string;
  /** Rechts daneben, z. B. ein kleiner Knopf. */
  action?: ReactNode;
};

/** Großer Seitentitel am Anfang eines Tabs, wie "Heute" im Ernährungstab. */
export function ScreenTitle({ title, sub, action }: Props) {
  return (
    <View style={styles.row}>
      <Animated.View entering={FadeIn.duration(250)} key={title} style={styles.text}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </Animated.View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  text: { flex: 1 },
  title: { ...typography.display, color: colors.text },
  sub: { ...typography.caption, color: colors.textMuted },
});
