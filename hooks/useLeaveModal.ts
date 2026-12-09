import { useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';

/**
 * Aus einem Modal oder dem Vollbild-Training heraus eine Seite in einem Tab öffnen.
 * Schließt erst alles über den Tabs, sonst läge die Zielseite unsichtbar unter dem Modal.
 */
export function useLeaveModal() {
  const router = useRouter();
  return useCallback(
    (href: Href) => {
      if (router.canDismiss()) router.dismissAll();
      router.navigate(href);
    },
    [router],
  );
}
