import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { DEFAULT_PROFILE, getProfile, saveProfile, type Profile } from './profileRepository';

type Ctx = {
  profile: Profile;
  update: (next: Profile) => Promise<void>;
};

const ProfileContext = createContext<Ctx>({ profile: DEFAULT_PROFILE, update: async () => {} });

/** Hält das Profil (Geschlecht, Name, Geburtsjahr, Körpergröße) global vor, damit jede Körperansicht weiß, welche Figur gezeichnet wird. */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);

  useEffect(() => {
    let active = true;
    getProfile(db).then((p) => {
      if (active) setProfile(p);
    });
    return () => {
      active = false;
    };
  }, [db]);

  const update = useCallback(
    async (next: Profile) => {
      setProfile(next);
      await saveProfile(db, next);
    },
    [db],
  );

  const value = useMemo<Ctx>(() => ({ profile, update }), [profile, update]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export const useProfile = (): Ctx => useContext(ProfileContext);
