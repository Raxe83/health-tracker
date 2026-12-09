import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

/** Griff-Strich oben mittig im Sheet: zeigt, dass man es nach unten wegziehen kann. */
export function SheetGrabber() {
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <View style={styles.bar} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingTop: spacing.sm + 2, paddingBottom: spacing.xs },
  bar: { width: 40, height: 5, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
});
