import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';

type Props = {
  icon: SymbolViewProps['name'];
  size?: number;
  /** Rund (Standard) oder abgerundetes Quadrat, z. B. für Mahlzeiten. */
  shape?: 'circle' | 'square';
};

/** Symbol in der Akzentfarbe auf getöntem Grund. Alle Symbole der App nutzen dieselbe Farbe, es gibt keine eigene je Bereich. */
export function IconBadge({ icon, size = 30, shape = 'circle' }: Props) {
  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, backgroundColor: colors.accentSoft, borderRadius: shape === 'circle' ? radius.pill : radius.md },
      ]}>
      <SymbolView name={icon} size={Math.round(size * 0.52)} tintColor={colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});
