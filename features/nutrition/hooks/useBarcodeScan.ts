import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';

import { createFood, getFoodByBarcode, setServing } from '../foodRepository';
import { lookupBarcode } from '../openFoodFacts';
import type { Food } from '../types';

/**
 * Barcode verarbeiten: erst lokal suchen (Cache), dann Open Food Facts, sonst manuell anlegen.
 * Gefundene Produkte werden lokal gespeichert und sind danach offline verfügbar.
 */
export function useBarcodeScan(meal?: string, day?: string) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failedCode, setFailedCode] = useState<string | null>(null);
  const lock = useRef(false);

  const openAmount = (foodId: number) =>
    router.replace({ pathname: '/meal-add', params: { foodId: String(foodId), meal, day } });

  const openManual = (barcode: string) =>
    router.replace({ pathname: '/food-form', params: { barcode, meal, day } });

  /** Ergänzt bei früher gescannten Produkten die Portion. Eigene Angaben werden nie überschrieben. */
  const completeServing = async (food: Food, code: string) => {
    if (food.source !== 'off' || food.servingLabel) return;
    const found = await lookupBarcode(code).catch(() => null);
    if (!found?.servingG) return;
    if (food.servingG === null || (found.servingLabel && Math.abs(food.servingG - found.servingG) < 0.5)) {
      await setServing(db, food.id, found.servingG, found.servingLabel);
    }
  };

  const handle = async (code: string) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const local = await getFoodByBarcode(db, code);
      if (local) {
        await completeServing(local, code);
        return openAmount(local.id);
      }
      const found = await lookupBarcode(code);
      if (found) return openAmount(await createFood(db, found));
      openManual(code);
    } catch {
      setFailedCode(code);
      setBusy(false);
    }
  };

  const retry = () => {
    lock.current = false;
    setFailedCode(null);
  };

  return { handle, busy, failedCode, retry, openManual };
}
