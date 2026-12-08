export type RepeatKind = 'interval' | 'weekdays';

export type Reminder = {
  id: number;
  title: string;
  note: string | null;
  hour: number;
  minute: number;
  repeat: RepeatKind;
  /** Bei "interval": 1 = täglich, 3 = alle drei Tage. */
  intervalDays: number;
  /** Bei "weekdays": 0 = Montag bis 6 = Sonntag. */
  weekdays: number[];
  /** Erster Tag (YYYY-MM-DD), von dem aus der Abstand gezählt wird. */
  startDay: string;
  isActive: boolean;
};

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const pad = (n: number) => String(n).padStart(2, '0');

const parts = (day: string) => day.split('-').map(Number) as [number, number, number];
const utc = (day: string) => {
  const [y, m, d] = parts(day);
  return Date.UTC(y, m - 1, d);
};
const toDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const timeLabel = (hour: number, minute: number) => `${pad(hour)}:${pad(minute)}`;

/** Ist die Erinnerung an diesem Tag fällig? Rechnet in UTC, damit die Zeitumstellung keinen Tag verschiebt. */
export function isDueOn(r: Reminder, day: string): boolean {
  if (day < r.startDay) return false;
  if (r.repeat === 'weekdays') {
    return r.weekdays.includes((new Date(utc(day)).getUTCDay() + 6) % 7);
  }
  const diff = Math.round((utc(day) - utc(r.startDay)) / 86400000);
  return diff % Math.max(1, r.intervalDays) === 0;
}

export function describeSchedule(r: Reminder): string {
  const when =
    r.repeat === 'weekdays'
      ? [...r.weekdays].sort((a, b) => a - b).map((d) => WEEKDAYS[d]).join(', ')
      : r.intervalDays <= 1
        ? 'Täglich'
        : `Alle ${r.intervalDays} Tage`;
  return `${when} um ${timeLabel(r.hour, r.minute)}`;
}

export type Occurrence = { reminder: Reminder; day: string; date: Date };

export const doneKey = (reminderId: number, day: string) => `${reminderId}|${day}`;

/** Die nächsten Benachrichtigungstermine: nur aktive, in der Zukunft und noch nicht abgehakt. */
export function upcoming(reminders: Reminder[], done: Set<string>, now: Date, horizonDays = 30, max = 200): Occurrence[] {
  const list: Occurrence[] = [];
  for (let offset = 0; offset < horizonDays; offset++) {
    for (const reminder of reminders) {
      if (!reminder.isActive) continue;
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, reminder.hour, reminder.minute);
      const day = toDay(date);
      if (date <= now || !isDueOn(reminder, day) || done.has(doneKey(reminder.id, day))) continue;
      list.push({ reminder, day, date });
    }
  }
  return list.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, max);
}
