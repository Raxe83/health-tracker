import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseMode, PlanItemTargets } from '@/features/training/types';
import { insertExerciseSets } from './freeSession';

/** Grund für "Schmerz": hier wird zusätzlich die Schmerzstärke erfasst und im Symptom-Log vermerkt. */
export const PAIN_REASON = 'Schmerz';
export const SKIP_REASONS = [PAIN_REASON, 'Gerät belegt', 'Keine Zeit', 'Sonstiges'] as const;

/** Markiert alle noch offenen Sätze der Übung als übersprungen. Erledigte Sätze bleiben unverändert. */
export async function skipExercise(
  db: SQLiteDatabase,
  sessionId: number,
  itemOrder: number,
  reason: string,
  pain: number,
): Promise<void> {
  await db.runAsync(
    'UPDATE workout_set SET skipped = 1, skip_reason = ?, pain = ? WHERE session_id = ? AND item_order = ? AND done = 0',
    [reason, reason === PAIN_REASON ? pain : 0, sessionId, itemOrder],
  );
}

/** Nimmt das Überspringen zurück. */
export async function unskipExercise(db: SQLiteDatabase, sessionId: number, itemOrder: number): Promise<void> {
  await db.runAsync(
    'UPDATE workout_set SET skipped = 0, skip_reason = NULL, pain = 0 WHERE session_id = ? AND item_order = ? AND skipped = 1',
    [sessionId, itemOrder],
  );
}

/**
 * Ersetzt eine Übung durch eine andere. Hat die alte Übung noch keinen erledigten Satz, wird sie
 * einfach ausgetauscht. Sonst bleiben ihre erledigten Sätze erhalten, die offenen gelten als
 * übersprungen ("Ersetzt durch ...") und die neue Übung folgt direkt danach.
 */
export async function replaceExercise(
  db: SQLiteDatabase,
  sessionId: number,
  oldOrder: number,
  exercise: { id: number; name: string; mode: ExerciseMode },
  targets: PlanItemTargets,
): Promise<void> {
  const done = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM workout_set WHERE session_id = ? AND item_order = ? AND done = 1',
    [sessionId, oldOrder],
  );
  await db.withTransactionAsync(async () => {
    let newOrder = oldOrder;
    if ((done?.n ?? 0) === 0) {
      await db.runAsync('DELETE FROM workout_set WHERE session_id = ? AND item_order = ?', [sessionId, oldOrder]);
    } else {
      await db.runAsync(
        'UPDATE workout_set SET skipped = 1, skip_reason = ? WHERE session_id = ? AND item_order = ? AND done = 0',
        [`Ersetzt durch ${exercise.name}`, sessionId, oldOrder],
      );
      await db.runAsync('UPDATE workout_set SET item_order = item_order + 1 WHERE session_id = ? AND item_order > ?', [
        sessionId,
        oldOrder,
      ]);
      newOrder = oldOrder + 1;
    }
    await insertExerciseSets(db, sessionId, newOrder, exercise, targets);
  });
}

/**
 * Verschiebt eine Übung innerhalb der Einheit an eine neue Position (0 = ganz vorne).
 * Die Positionen werden danach lückenlos neu vergeben.
 */
export async function moveExercise(db: SQLiteDatabase, sessionId: number, fromOrder: number, toIndex: number): Promise<void> {
  const rows = await db.getAllAsync<{ item_order: number }>(
    'SELECT DISTINCT item_order FROM workout_set WHERE session_id = ? ORDER BY item_order',
    [sessionId],
  );
  const orders = rows.map((r) => r.item_order);
  const from = orders.indexOf(fromOrder);
  const target = Math.max(0, Math.min(toIndex, orders.length - 1));
  if (from < 0 || from === target) return;
  const next = [...orders];
  next.splice(from, 1);
  next.splice(target, 0, fromOrder);
  await db.withTransactionAsync(async () => {
    // Erst auf negative Zwischenwerte, damit sich alte und neue Positionen nicht in die Quere kommen.
    for (const [index, order] of next.entries()) {
      await db.runAsync('UPDATE workout_set SET item_order = ? WHERE session_id = ? AND item_order = ?', [
        -(index + 1),
        sessionId,
        order,
      ]);
    }
    await db.runAsync('UPDATE workout_set SET item_order = -item_order - 1 WHERE session_id = ? AND item_order < 0', [sessionId]);
  });
}
