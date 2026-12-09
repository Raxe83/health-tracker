import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { dayKey } from '@/utils/date';
import type { RepeatKind } from './logic';
import { ensurePermission, syncNotifications } from './notifications';
import { deleteReminder, getReminder, saveReminder } from './repository';
import { dialog, toast } from '@/features/feedback/feedback';

export type Frequency = 'daily' | 'interval' | 'weekdays';

export const inDays = (offset: number) => {
  const now = new Date();
  return dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
};

export function useReminderForm(id?: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [ready, setReady] = useState(!id);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [hour, setHour] = useState<number | null>(9);
  const [minute, setMinute] = useState<number | null>(0);
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [intervalDays, setIntervalDays] = useState<number | null>(3);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [startDay, setStartDay] = useState(inDays(0));
  const [isActive, setActive] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getReminder(db, id).then((r) => {
      if (!r || !active) return;
      setTitle(r.title);
      setNote(r.note ?? '');
      setHour(r.hour);
      setMinute(r.minute);
      setFrequency(r.repeat === 'weekdays' ? 'weekdays' : r.intervalDays > 1 ? 'interval' : 'daily');
      if (r.intervalDays > 1) setIntervalDays(r.intervalDays);
      setWeekdays(r.weekdays);
      setStartDay(r.startDay);
      setActive(r.isActive);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const toggleWeekday = (day: number) =>
    setWeekdays((list) => (list.includes(day) ? list.filter((d) => d !== day) : [...list, day]));

  const canSave = title.trim().length > 0 && hour !== null && (frequency !== 'weekdays' || weekdays.length > 0);

  const save = async () => {
    if (!canSave || hour === null) return;
    const repeat: RepeatKind = frequency === 'weekdays' ? 'weekdays' : 'interval';
    await saveReminder(
      db,
      {
        title: title.trim(),
        note: note.trim() || null,
        hour: Math.min(23, Math.max(0, Math.round(hour))),
        minute: Math.min(59, Math.max(0, Math.round(minute ?? 0))),
        repeat,
        intervalDays: frequency === 'interval' ? Math.max(2, Math.round(intervalDays ?? 3)) : 1,
        weekdays: frequency === 'weekdays' ? weekdays : [],
        startDay,
        isActive,
      },
      id,
    );
    const permission = await ensurePermission(true);
    await syncNotifications(db);
    if (permission === 'denied') {
      dialog('Gespeichert, aber ohne Benachrichtigung', 'Erlaube Benachrichtigungen in den Handy-Einstellungen, damit die App dich erinnert.');
    } else {
      toast.success('Erinnerung gespeichert');
    }
    router.back();
  };

  const remove = () =>
    dialog('Erinnerung löschen?', 'Auch die abgehakten Tage werden gelöscht.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          if (!id) return;
          await deleteReminder(db, id);
          await syncNotifications(db);
          toast.deleted('Erinnerung gelöscht');
          router.back();
        },
      },
    ]);

  return {
    ready, title, setTitle, note, setNote, hour, setHour, minute, setMinute, frequency, setFrequency,
    intervalDays, setIntervalDays, weekdays, toggleWeekday, startDay, setStartDay, isActive, setActive,
    canSave, save, remove, isEdit: Boolean(id),
  };
}
