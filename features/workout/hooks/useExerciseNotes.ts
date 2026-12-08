import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { addNote, deleteNote, listNotes, setNotePinned, type ExerciseNote } from '../noteRepository';

/** Notizen einer Übung in einer Einheit. Änderungen laden die Liste sofort neu. */
export function useExerciseNotes(exerciseId: number, sessionId: number) {
  const db = useSQLiteContext();
  const [notes, setNotes] = useState<ExerciseNote[]>([]);
  const [draft, setDraft] = useState('');
  const [pinNew, setPinNew] = useState(false);
  const [adding, setAdding] = useState(false);

  const reload = useCallback(async () => {
    setNotes(await listNotes(db, exerciseId, sessionId));
  }, [db, exerciseId, sessionId]);

  useEffect(() => {
    let active = true;
    listNotes(db, exerciseId, sessionId).then((loaded) => {
      if (active) setNotes(loaded);
    });
    return () => {
      active = false;
    };
  }, [db, exerciseId, sessionId]);

  const add = async () => {
    const text = draft.trim();
    if (!text) return;
    await addNote(db, exerciseId, sessionId, text, pinNew);
    setDraft('');
    setPinNew(false);
    setAdding(false);
    await reload();
  };

  const togglePin = async (note: ExerciseNote) => {
    await setNotePinned(db, note.id, !note.pinned);
    await reload();
  };

  const remove = async (note: ExerciseNote) => {
    await deleteNote(db, note.id);
    await reload();
  };

  return { notes, draft, setDraft, pinNew, setPinNew, adding, setAdding, add, togglePin, remove };
}
