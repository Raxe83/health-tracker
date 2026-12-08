import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';

/**
 * Pausentimer: zählt herunter, vibriert bei null und zählt danach weiter (Überzeit),
 * bis er übersprungen oder durch den nächsten Satz neu gestartet wird.
 */
export function useRestTimer() {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const notified = useRef(false);

  useEffect(() => {
    if (endAt === null) return;
    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endAt && !notified.current) {
        notified.current = true;
        Vibration.vibrate([0, 300, 150, 300]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }, 250);
    return () => clearInterval(interval);
  }, [endAt]);

  const start = (seconds: number) => {
    const current = Date.now();
    notified.current = false;
    setNow(current);
    setEndAt(current + seconds * 1000);
  };

  /** Verlängert oder verkürzt die laufende Pause. */
  const adjust = (seconds: number) => {
    setEndAt((value) => {
      if (value === null) return value;
      const next = value + seconds * 1000;
      notified.current = next <= Date.now();
      return next;
    });
  };

  const diff = endAt === null ? 0 : Math.ceil((endAt - now) / 1000);
  return {
    active: endAt !== null,
    remaining: Math.max(0, diff),
    overtime: Math.max(0, -diff),
    start,
    adjust,
    skip: () => setEndAt(null),
  };
}
