import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, radius, spacing } from '@/constants/theme';
import { useBarcodeScan } from '@/features/nutrition/hooks/useBarcodeScan';

export default function BarcodeScanScreen() {
  const { meal, day } = useLocalSearchParams<{ meal?: string; day?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const scan = useBarcodeScan(meal, day);

  if (!permission) return <View style={styles.screen} />;

  if (!permission.granted) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.text}>Für den Barcode-Scan braucht die App Zugriff auf die Kamera.</Text>
        <Button label="Kamera erlauben" onPress={requestPermission} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        facing="back"
        onBarcodeScanned={scan.busy || scan.failedCode ? undefined : ({ data }) => scan.handle(data)}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.frameWrap}>
        <View style={styles.frame} />
      </View>
      <View style={styles.bottom}>
        {scan.failedCode ? (
          <>
            <Text style={styles.text}>Keine Verbindung zu Open Food Facts. Du kannst das Produkt auch von Hand anlegen.</Text>
            <Button label="Von Hand anlegen" onPress={() => scan.openManual(scan.failedCode ?? '')} />
            <Button label="Erneut scannen" onPress={scan.retry} variant="secondary" />
          </>
        ) : (
          <Text style={styles.text}>{scan.busy ? 'Suche Produkt ...' : 'Barcode in den Rahmen halten'}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
  frameWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 280, height: 160, borderRadius: radius.md, borderWidth: 3, borderColor: colors.accent },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: 'rgba(11,11,12,0.85)',
  },
  text: { color: colors.text, fontSize: 16, textAlign: 'center' },
});
