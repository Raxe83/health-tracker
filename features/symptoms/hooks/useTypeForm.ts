import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { archiveType, createType, getType, updateType } from '../repository';

export function useTypeForm(id?: number) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [name, setName] = useState('');
  const [jointDetails, setJointDetails] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getType(db, id).then((type) => {
      if (!type || !active) return;
      setName(type.name);
      setJointDetails(type.jointDetails);
    });
    return () => {
      active = false;
    };
  }, [db, id]);

  const canSave = name.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    if (id) await updateType(db, id, name.trim(), jointDetails);
    else await createType(db, name.trim(), jointDetails);
    router.back();
  };

  const archive = async () => {
    if (!id) return;
    await archiveType(db, id);
    router.back();
  };

  return { name, setName, jointDetails, setJointDetails, canSave, save, archive, isEdit: Boolean(id) };
}
