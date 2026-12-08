import type { SQLiteDatabase } from 'expo-sqlite';

import { dayKey } from '@/utils/date';
import { upcoming } from './logic';
import { listDone, listReminders } from './repository';

const CHANNEL = 'reminders';

type Api = typeof import('expo-notifications');
let api: Api | null | undefined;

/** Erst bei Bedarf laden: fehlt das native Modul (z. B. in Expo Go), läuft der Rest der App weiter. */
function load(): Api | null {
  if (api !== undefined) return api;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require('expo-notifications') as Api;
    loaded.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
      }),
    });
    api = loaded;
  } catch {
    api = null;
  }
  return api;
}

export type NotificationState = 'ok' | 'denied' | 'unavailable';

/** Fragt bei Bedarf nach der Erlaubnis. Auf Android muss dafür zuerst der Kanal existieren. */
export async function ensurePermission(ask: boolean): Promise<NotificationState> {
  const n = load();
  if (!n) return 'unavailable';
  try {
    await n.setNotificationChannelAsync(CHANNEL, { name: 'Erinnerungen', importance: n.AndroidImportance.HIGH });
    let status = await n.getPermissionsAsync();
    if (!status.granted && ask) status = await n.requestPermissionsAsync();
    return status.granted ? 'ok' : 'denied';
  } catch {
    return 'unavailable';
  }
}

async function schedule(db: SQLiteDatabase): Promise<void> {
  if ((await ensurePermission(false)) !== 'ok') return;
  const n = load();
  if (!n) return;
  const [reminders, done] = await Promise.all([listReminders(db), listDone(db, dayKey(new Date()))]);
  await n.cancelAllScheduledNotificationsAsync();
  for (const o of upcoming(reminders, done, new Date())) {
    await n.scheduleNotificationAsync({
      content: { title: o.reminder.title, body: o.reminder.note ?? 'Hak es in der App ab, wenn du es erledigt hast.' },
      trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: o.date, channelId: CHANNEL },
    });
  }
}

let queue: Promise<void> = Promise.resolve();

/**
 * Plant alle Benachrichtigungen der nächsten 30 Tage neu. Läuft beim App-Start und nach jeder Änderung,
 * nacheinander, damit sich zwei Läufe nicht in die Quere kommen.
 */
export function syncNotifications(db: SQLiteDatabase): Promise<void> {
  queue = queue.then(() => schedule(db)).catch(() => undefined);
  return queue;
}
