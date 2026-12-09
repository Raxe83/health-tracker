import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { catalogImage } from '../catalogImport';

/**
 * Erstes Bild je Übung als fertige URL, z. B. für Vorschaubilder im Training.
 * Eigene Übungen ohne Bild fehlen in der Liste.
 */
export function useExerciseImages(exerciseIds: number[]): Record<number, string> {
  const db = useSQLiteContext();
  const [images, setImages] = useState<Record<number, string>>({});
  // Als Text, damit ein neues Array mit denselben Übungen nicht neu lädt.
  const key = [...new Set(exerciseIds)].sort((a, b) => a - b).join(',');

  useEffect(() => {
    if (!key) return;
    let active = true;
    db.getAllAsync<{ id: number; images: string }>(`SELECT id, images FROM exercise WHERE id IN (${key})`).then((rows) => {
      if (!active) return;
      const next: Record<number, string> = {};
      for (const row of rows) {
        try {
          const list: unknown = JSON.parse(row.images);
          const first = Array.isArray(list) ? list.find((v): v is string => typeof v === 'string') : undefined;
          if (first) next[row.id] = catalogImage(first);
        } catch {
          // Kaputte Bildliste: dann eben ohne Vorschaubild.
        }
      }
      setImages(next);
    });
    return () => {
      active = false;
    };
  }, [db, key]);

  return images;
}
