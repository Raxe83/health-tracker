import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Lädt bei jedem Fokus des Screens neu, damit Änderungen aus Modals sofort sichtbar sind. */
export function useFocusLoad<T>(initial: T, load: () => Promise<T>): T {
  const [data, setData] = useState<T>(initial);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().then((result) => {
        if (active) setData(result);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );
  return data;
}
