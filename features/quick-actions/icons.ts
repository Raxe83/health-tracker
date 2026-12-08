import type { SymbolViewProps } from 'expo-symbols';

type SymbolName = Exclude<SymbolViewProps['name'], string>;

const symbol = (ios: NonNullable<SymbolName['ios']>, android: NonNullable<SymbolName['android']>): SymbolName => ({
  ios,
  android,
  web: android,
});

export const ICONS = {
  meal: symbol('fork.knife', 'restaurant'),
  body: symbol('scalemass.fill', 'monitor_weight'),
  profile: symbol('person.fill', 'person'),
  freeWorkout: symbol('play.fill', 'play_arrow'),
  reminders: symbol('bell.fill', 'notifications'),
  settings: symbol('gearshape.fill', 'settings'),
  week: symbol('calendar', 'calendar_month'),
  rest: symbol('moon.zzz.fill', 'bedtime'),
  plan: symbol('list.bullet.clipboard.fill', 'post_add'),
  exercise: symbol('dumbbell.fill', 'fitness_center'),
  library: symbol('books.vertical.fill', 'menu_book'),
  barcode: symbol('barcode.viewfinder', 'barcode_scanner'),
  photo: symbol('camera.fill', 'photo_camera'),
  recipes: symbol('book.fill', 'skillet'),
  goals: symbol('target', 'track_changes'),
  thigh: symbol('ruler.fill', 'straighten'),
  calf: symbol('ruler', 'square_foot'),
  knee: symbol('figure.walk', 'orthopedics'),
  newSymptom: symbol('plus.circle.fill', 'add_circle'),
};

/** Symptome legt der Nutzer selbst an, daher wird das Symbol aus dem Namen abgeleitet. */
const SYMPTOM_ICONS: [RegExp, SymbolName][] = [
  [/knie|gelenk|hüfte|schulter|knöchel/i, ICONS.knee],
  [/kopf|migräne/i, symbol('brain.head.profile', 'psychology')],
  [/nase|nebenhöhle|husten|erkältung|atem|hals/i, symbol('wind', 'air')],
  [/rücken|nacken/i, symbol('figure.stand', 'accessibility_new')],
  [/magen|bauch|darm|übel/i, symbol('cross.vial.fill', 'gastroenterology')],
  [/schlaf|müde/i, symbol('moon.zzz.fill', 'bedtime')],
];

export const symptomIcon = (name: string): SymbolName =>
  SYMPTOM_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? symbol('heart.text.square.fill', 'monitor_heart');
