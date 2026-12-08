// Wandelt dist/exercises.json aus github.com/yuhonas/free-exercise-db (Unlicense) in den kompakten
// App-Katalog features/training/data/exerciseCatalog.json um.
// Aufruf: node scripts/build-exercise-catalog.cjs <pfad/zu/exercises.json>
const fs = require('fs');

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

const MUSCLE = {
  abdominals: 'abs', hamstrings: 'hamstrings', calves: 'calves', shoulders: 'shoulders',
  adductors: 'adductors', glutes: 'glutes', quadriceps: 'quads', biceps: 'biceps',
  forearms: 'forearms', abductors: 'abductors', triceps: 'triceps', chest: 'chest',
  'lower back': 'lower_back', traps: 'traps', 'middle back': 'lats', lats: 'lats',
};
const EQUIPMENT = {
  'body only': 'Körpergewicht', machine: 'Maschine', other: 'Sonstiges', 'foam roll': 'Sonstiges',
  kettlebells: 'Kettlebell', dumbbell: 'Kurzhantel', cable: 'Kabelzug', barbell: 'Langhantel',
  bands: 'Band', 'medicine ball': 'Sonstiges', 'exercise ball': 'Sonstiges', 'e-z curl bar': 'Langhantel',
};
const WEIGHTED = new Set(['Langhantel', 'Kurzhantel', 'Kabelzug', 'Maschine', 'Kettlebell']);

const muscles = (list) => [...new Set(list.map((m) => MUSCLE[m]).filter(Boolean))];

const out = src.map((e) => {
  const equipment = EQUIPMENT[e.equipment ?? 'body only'] ?? 'Sonstiges';
  const stretch = e.category === 'stretching';
  const cardio = e.category === 'cardio';
  const hold = /\b(plank|hold|wall sit|isometric|bridge hold)\b/i.test(e.name);
  const category = stretch ? 'mobility' : cardio ? 'cardio' : 'strength';
  const mode = stretch || cardio || hold ? 'time' : WEIGHTED.has(equipment) ? 'weight_reps' : 'reps';
  return {
    id: e.id,
    name: e.name,
    equipment,
    category,
    mode,
    primary: muscles(e.primaryMuscles),
    secondary: muscles(e.secondaryMuscles).filter((m) => !muscles(e.primaryMuscles).includes(m)),
    instructions: e.instructions,
    images: e.images,
  };
});

fs.writeFileSync('features/training/data/exerciseCatalog.json', JSON.stringify(out));
console.log(out.length, 'Übungen,', Math.round(fs.statSync('features/training/data/exerciseCatalog.json').size / 1024), 'KB');
