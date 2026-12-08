import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Versionierte Migrationen. Index + 1 entspricht PRAGMA user_version.
 * Neue Änderungen immer als neuen Eintrag anhängen, nie bestehende ändern.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE symptom_type (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE symptom_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type_id INTEGER NOT NULL REFERENCES symptom_type(id),
    logged_at TEXT NOT NULL,
    severity INTEGER NOT NULL CHECK (severity BETWEEN 0 AND 10),
    side TEXT,
    triggers TEXT NOT NULL DEFAULT '[]',
    medication TEXT,
    knee_details TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_symptom_log_type_time ON symptom_log(type_id, logged_at);
  INSERT INTO symptom_type (key, name, sort_order) VALUES
    ('knee', 'Knie', 1),
    ('headache', 'Kopfschmerz', 2),
    ('sinus', 'Nebenhöhlen', 3);
  `,
  // Keine festen Symptome mehr: Typen legt der Nutzer selbst an.
  `
  ALTER TABLE symptom_type ADD COLUMN joint_details INTEGER NOT NULL DEFAULT 0;
  UPDATE symptom_type SET joint_details = 1 WHERE key = 'knee';
  DELETE FROM symptom_type WHERE id NOT IN (SELECT DISTINCT type_id FROM symptom_log);
  `,
  // Phase 2: Übungsbibliothek und Trainingspläne.
  `
  CREATE TABLE exercise (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    muscle_group TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('strength','rehab','mobility','cardio')),
    mode TEXT NOT NULL CHECK (mode IN ('weight_reps','reps','time')),
    note TEXT,
    is_custom INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE plan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    is_rehab INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE plan_day (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_id INTEGER NOT NULL REFERENCES plan(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE plan_exercise (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day_id INTEGER NOT NULL REFERENCES plan_day(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercise(id),
    sort_order INTEGER NOT NULL DEFAULT 0,
    sets INTEGER NOT NULL DEFAULT 3,
    reps INTEGER NOT NULL DEFAULT 10,
    weight REAL,
    rest_sec INTEGER NOT NULL DEFAULT 90
  );
  CREATE INDEX idx_plan_day_plan ON plan_day(plan_id);
  CREATE INDEX idx_plan_exercise_day ON plan_exercise(day_id);

  INSERT INTO exercise (name, muscle_group, category, mode) VALUES
    ('Kniebeuge', 'Beine', 'strength', 'weight_reps'),
    ('Beinpresse', 'Beine', 'strength', 'weight_reps'),
    ('Rumänisches Kreuzheben', 'Beine', 'strength', 'weight_reps'),
    ('Ausfallschritt', 'Beine', 'strength', 'weight_reps'),
    ('Beinstrecker', 'Beine', 'strength', 'weight_reps'),
    ('Beinbeuger', 'Beine', 'strength', 'weight_reps'),
    ('Hip Thrust', 'Gesäß', 'strength', 'weight_reps'),
    ('Wadenheben', 'Beine', 'strength', 'weight_reps'),
    ('Bankdrücken', 'Brust', 'strength', 'weight_reps'),
    ('Schulterdrücken', 'Schultern', 'strength', 'weight_reps'),
    ('Rudern', 'Rücken', 'strength', 'weight_reps'),
    ('Latzug', 'Rücken', 'strength', 'weight_reps'),
    ('Klimmzug', 'Rücken', 'strength', 'reps'),
    ('Bizepscurl', 'Arme', 'strength', 'weight_reps'),
    ('Trizepsdrücken', 'Arme', 'strength', 'weight_reps'),
    ('Plank', 'Rumpf', 'strength', 'time'),
    ('Wadendehnung', 'Beine', 'mobility', 'time'),
    ('Hüftbeuger-Dehnung', 'Beine', 'mobility', 'time'),
    ('Oberschenkel-Dehnung', 'Beine', 'mobility', 'time'),
    ('Radfahren', 'Ganzkörper', 'cardio', 'time'),
    ('Gehen', 'Ganzkörper', 'cardio', 'time');

  INSERT INTO exercise (name, muscle_group, category, mode, note) VALUES
    ('Quad Sets', 'Beine', 'rehab', 'reps', 'Vorlage: Oberschenkel anspannen, kurz halten. Mit Physio abstimmen.'),
    ('Straight Leg Raise', 'Beine', 'rehab', 'reps', 'Vorlage: gestrecktes Bein anheben. Mit Physio abstimmen.'),
    ('Terminal Knee Extension', 'Beine', 'rehab', 'reps', 'Vorlage: Kniestreckung mit Band. Mit Physio abstimmen.'),
    ('Wall Sit', 'Beine', 'rehab', 'time', 'Vorlage: Tiefe und Dauer nach Freigabe. Mit Physio abstimmen.'),
    ('Step-ups', 'Beine', 'rehab', 'reps', 'Vorlage: Stufenhöhe nach Freigabe. Mit Physio abstimmen.'),
    ('Hamstring Curl liegend', 'Beine', 'rehab', 'reps', 'Vorlage. Mit Physio abstimmen.'),
    ('Glute Bridge', 'Gesäß', 'rehab', 'reps', 'Vorlage. Mit Physio abstimmen.'),
    ('Clamshell', 'Gesäß', 'rehab', 'reps', 'Vorlage. Mit Physio abstimmen.'),
    ('Einbeinstand', 'Beine', 'rehab', 'time', 'Vorlage: Gleichgewicht und Kniestabilität. Mit Physio abstimmen.'),
    ('Heel Slides', 'Beine', 'rehab', 'reps', 'Vorlage: Beugung vorsichtig steigern. Mit Physio abstimmen.');
  `,
  // Phase 3: Workouts, Sätze und Einstellungen.
  `
  CREATE TABLE setting (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE workout_session (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_id INTEGER,
    name TEXT NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    feeling INTEGER CHECK (feeling BETWEEN 1 AND 5),
    note TEXT
  );
  CREATE TABLE workout_set (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES workout_session(id) ON DELETE CASCADE,
    plan_exercise_id INTEGER,
    exercise_id INTEGER NOT NULL REFERENCES exercise(id),
    exercise_name TEXT NOT NULL,
    mode TEXT NOT NULL,
    item_order INTEGER NOT NULL,
    set_index INTEGER NOT NULL,
    target_reps INTEGER NOT NULL,
    target_weight REAL,
    reps INTEGER NOT NULL,
    weight REAL,
    rpe INTEGER CHECK (rpe BETWEEN 1 AND 10),
    pain INTEGER NOT NULL DEFAULT 0 CHECK (pain BETWEEN 0 AND 10),
    done INTEGER NOT NULL DEFAULT 0,
    rest_sec INTEGER NOT NULL DEFAULT 90
  );
  CREATE INDEX idx_workout_set_session ON workout_set(session_id);
  CREATE INDEX idx_workout_set_exercise ON workout_set(exercise_id);
  `,
  // Phase 4: Ernährung (Lebensmittel pro 100 g, Mahlzeiten mit Nährwert-Snapshot).
  `
  CREATE TABLE food (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT,
    barcode TEXT UNIQUE,
    kcal REAL NOT NULL,
    protein REAL NOT NULL DEFAULT 0,
    carbs REAL NOT NULL DEFAULT 0,
    fat REAL NOT NULL DEFAULT 0,
    fiber REAL,
    sugar REAL,
    salt REAL,
    serving_g REAL,
    source TEXT NOT NULL DEFAULT 'custom' CHECK (source IN ('custom','off')),
    is_active INTEGER NOT NULL DEFAULT 1,
    last_used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE meal_entry (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    food_id INTEGER REFERENCES food(id),
    food_name TEXT NOT NULL,
    day TEXT NOT NULL,
    meal TEXT NOT NULL CHECK (meal IN ('breakfast','lunch','dinner','snack')),
    grams REAL NOT NULL,
    kcal REAL NOT NULL,
    protein REAL NOT NULL,
    carbs REAL NOT NULL,
    fat REAL NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_meal_entry_day ON meal_entry(day);
  CREATE INDEX idx_food_name ON food(name);
  `,
  // Phase 4: Rezepte. Ein Rezept ist zusätzlich ein normales Lebensmittel (pro 100 g), damit Suche und Loggen unverändert funktionieren.
  `
  CREATE TABLE recipe (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    food_id INTEGER NOT NULL UNIQUE REFERENCES food(id),
    servings REAL NOT NULL DEFAULT 1,
    total_g REAL
  );
  CREATE TABLE recipe_item (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL REFERENCES recipe(id) ON DELETE CASCADE,
    food_id INTEGER NOT NULL REFERENCES food(id),
    grams REAL NOT NULL
  );
  CREATE INDEX idx_recipe_item_recipe ON recipe_item(recipe_id);
  `,
  // Phase 5: Körpermaße (Gewicht und Umfänge).
  `
  CREATE TABLE body_measurement (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('weight','thigh','calf','knee')),
    value REAL NOT NULL CHECK (value > 0),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_body_kind_day ON body_measurement(kind, day);
  `,
  // Notizen pro Übung: angeheftete gelten immer, andere nur in der Einheit, in der sie entstanden sind.
  `
  CREATE TABLE exercise_note (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exercise_id INTEGER NOT NULL REFERENCES exercise(id),
    session_id INTEGER REFERENCES workout_session(id) ON DELETE SET NULL,
    text TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_exercise_note_exercise ON exercise_note(exercise_id);
  `,
  // Übungen überspringen: Sätze bleiben in der Einheit, werden aber als übersprungen vermerkt.
  `
  ALTER TABLE workout_set ADD COLUMN skipped INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE workout_set ADD COLUMN skip_reason TEXT;
  `,
  // Übungen: Ausrüstung sowie Haupt- und Hilfsmuskeln (kommagetrennte Schlüssel, siehe features/training/muscles.ts).
  `
  ALTER TABLE exercise ADD COLUMN equipment TEXT NOT NULL DEFAULT 'Sonstiges';
  ALTER TABLE exercise ADD COLUMN primary_muscles TEXT NOT NULL DEFAULT '';
  ALTER TABLE exercise ADD COLUMN secondary_muscles TEXT NOT NULL DEFAULT '';
  UPDATE exercise SET equipment = 'Langhantel', primary_muscles = 'quads', secondary_muscles = 'glutes,hamstrings,adductors,lower_back' WHERE name = 'Kniebeuge' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Maschine', primary_muscles = 'quads', secondary_muscles = 'glutes,hamstrings,adductors' WHERE name = 'Beinpresse' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Langhantel', primary_muscles = 'hamstrings', secondary_muscles = 'glutes,lower_back,forearms' WHERE name = 'Rumänisches Kreuzheben' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Kurzhantel', primary_muscles = 'quads', secondary_muscles = 'glutes,hamstrings,adductors' WHERE name = 'Ausfallschritt' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Maschine', primary_muscles = 'quads', secondary_muscles = '' WHERE name = 'Beinstrecker' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Maschine', primary_muscles = 'hamstrings', secondary_muscles = 'calves' WHERE name = 'Beinbeuger' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Langhantel', primary_muscles = 'glutes', secondary_muscles = 'hamstrings,adductors' WHERE name = 'Hip Thrust' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Maschine', primary_muscles = 'calves', secondary_muscles = '' WHERE name = 'Wadenheben' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Langhantel', primary_muscles = 'chest', secondary_muscles = 'shoulders,triceps' WHERE name = 'Bankdrücken' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Kurzhantel', primary_muscles = 'shoulders', secondary_muscles = 'triceps,traps' WHERE name = 'Schulterdrücken' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Kabelzug', primary_muscles = 'lats', secondary_muscles = 'traps,biceps,forearms,lower_back' WHERE name = 'Rudern' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Kabelzug', primary_muscles = 'lats', secondary_muscles = 'biceps,forearms,traps' WHERE name = 'Latzug' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'lats', secondary_muscles = 'biceps,forearms,traps,abs' WHERE name = 'Klimmzug' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Kurzhantel', primary_muscles = 'biceps', secondary_muscles = 'forearms' WHERE name = 'Bizepscurl' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Kabelzug', primary_muscles = 'triceps', secondary_muscles = '' WHERE name = 'Trizepsdrücken' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'abs', secondary_muscles = 'obliques,shoulders,glutes' WHERE name = 'Plank' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'calves', secondary_muscles = '' WHERE name = 'Wadendehnung' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = 'abs' WHERE name = 'Hüftbeuger-Dehnung' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = '' WHERE name = 'Oberschenkel-Dehnung' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Maschine', primary_muscles = 'quads', secondary_muscles = 'glutes,hamstrings,calves,adductors' WHERE name = 'Radfahren' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = 'glutes,hamstrings,calves' WHERE name = 'Gehen' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = '' WHERE name = 'Quad Sets' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = 'abs' WHERE name = 'Straight Leg Raise' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Band', primary_muscles = 'quads', secondary_muscles = 'glutes' WHERE name = 'Terminal Knee Extension' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = 'glutes,adductors,calves' WHERE name = 'Wall Sit' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'quads', secondary_muscles = 'glutes,hamstrings,calves' WHERE name = 'Step-ups' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'hamstrings', secondary_muscles = 'calves' WHERE name = 'Hamstring Curl liegend' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'glutes', secondary_muscles = 'hamstrings,lower_back' WHERE name = 'Glute Bridge' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Band', primary_muscles = 'glutes', secondary_muscles = 'abductors' WHERE name = 'Clamshell' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'calves', secondary_muscles = 'quads,glutes,abductors' WHERE name = 'Einbeinstand' AND is_custom = 0;
  UPDATE exercise SET equipment = 'Körpergewicht', primary_muscles = 'hamstrings', secondary_muscles = 'quads' WHERE name = 'Heel Slides' AND is_custom = 0;
  `,
  // Übungskatalog: Herkunft, Ausführungsschritte und Bilder (relative Pfade) importierter Übungen.
  `
  ALTER TABLE exercise ADD COLUMN source_id TEXT;
  ALTER TABLE exercise ADD COLUMN instructions TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE exercise ADD COLUMN images TEXT NOT NULL DEFAULT '[]';
  CREATE UNIQUE INDEX idx_exercise_source ON exercise(source_id) WHERE source_id IS NOT NULL;
  `,
  // Wochenplanung: ein Plan-Tag pro Wochentag (0 = Montag). Einheiten merken sich ihren Plan-Tag für die Auswertung.
  `
  CREATE TABLE schedule (
    weekday INTEGER PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
    day_id INTEGER NOT NULL REFERENCES plan_day(id) ON DELETE CASCADE
  );
  ALTER TABLE workout_session ADD COLUMN plan_day_id INTEGER;
  `,
  // Rezeptkarte: Zubereitungsschritte (JSON-Liste), Zeit in Minuten und pro Zutat ob sie schon vorhanden ist.
  `
  ALTER TABLE recipe ADD COLUMN steps TEXT NOT NULL DEFAULT '[]';
  ALTER TABLE recipe ADD COLUMN prep_minutes INTEGER;
  ALTER TABLE recipe_item ADD COLUMN have INTEGER NOT NULL DEFAULT 0;
  `,
  // Übungen: Link zum Video (z. B. Instagram), um die Ausführung später nachzuschauen.
  `
  ALTER TABLE exercise ADD COLUMN link TEXT;
  `,
  // Erinnerungen (z. B. Kreatin, Tabletten) und welche Termine abgehakt wurden.
  `
  CREATE TABLE reminder (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    note TEXT,
    hour INTEGER NOT NULL CHECK (hour BETWEEN 0 AND 23),
    minute INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 59),
    repeat TEXT NOT NULL CHECK (repeat IN ('interval','weekdays')),
    interval_days INTEGER NOT NULL DEFAULT 1 CHECK (interval_days >= 1),
    weekdays TEXT NOT NULL DEFAULT '',
    start_day TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE reminder_done (
    reminder_id INTEGER NOT NULL REFERENCES reminder(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    done_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (reminder_id, day)
  );
  `,
  // Die mitgelieferten Startübungen (ohne Bilder und Anleitung) weichen dem Katalog. Was in Plänen oder im
  // Verlauf steckt, wird nur ausgeblendet. Selbst ergänzte Anleitungen oder Links bleiben erhalten.
  `
  UPDATE exercise SET is_active = 0
    WHERE is_custom = 0 AND source_id IS NULL AND instructions = '[]' AND link IS NULL;
  DELETE FROM exercise
    WHERE is_custom = 0 AND source_id IS NULL AND is_active = 0
      AND id NOT IN (SELECT exercise_id FROM plan_exercise)
      AND id NOT IN (SELECT exercise_id FROM workout_set)
      AND id NOT IN (SELECT exercise_id FROM exercise_note);
  `,
  // Wochenplanung: Ruhetage werden jetzt gespeichert, Trainingstage gehen auch ohne festen Plan-Tag.
  `
  CREATE TABLE schedule_new (
    weekday INTEGER PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
    kind TEXT NOT NULL DEFAULT 'training' CHECK (kind IN ('training','rest')),
    day_id INTEGER REFERENCES plan_day(id) ON DELETE CASCADE
  );
  INSERT INTO schedule_new (weekday, day_id) SELECT weekday, day_id FROM schedule;
  DROP TABLE schedule;
  ALTER TABLE schedule_new RENAME TO schedule;
  `,
  // Name der Portion eines Lebensmittels, z. B. Scheibe. serving_g ist das Gewicht einer davon.
  `
  ALTER TABLE food ADD COLUMN serving_label TEXT;
  `,
];

/** Stand des Datenbankschemas, den diese App-Version versteht. */
export const SCHEMA_VERSION = MIGRATIONS.length;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (let version = current; version < MIGRATIONS.length; version++) {
    const sql = MIGRATIONS[version];
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(sql);
    });
    await db.execAsync(`PRAGMA user_version = ${version + 1}`);
  }
}
