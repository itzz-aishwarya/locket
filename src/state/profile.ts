// The player's own profile. Kept on the device for now (M1); moves to the server in M5.
import { useEffect, useState } from 'preact/hooks';
import { DEFAULT_LOOK, type Look } from '../avatar/catalog';
import { applyTheme, themeOf } from '../ui/theme';

export type Profile = { name: string; look: Look };

const KEY = 'locket.profile.v1';

function read(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Profile;
    return p && typeof p.name === 'string' && p.look ? p : null;
  } catch {
    return null;
  }
}

let current: Profile | null = read();
applyTheme(themeOf(current?.look));
const listeners = new Set<(p: Profile | null) => void>();

export function getProfile() {
  return current;
}

export function saveProfile(p: Profile) {
  current = p;
  applyTheme(themeOf(p.look));
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Private browsing or storage full: keep it for this session only.
  }
  listeners.forEach((l) => l(current));
}

/** Subscribe outside Preact (the game scene). Returns an unsubscribe function. */
export function onProfile(cb: (p: Profile | null) => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

export function useProfile() {
  const [p, setP] = useState(current);
  useEffect(() => {
    setP(current); // catch up on any save made before this component subscribed
    listeners.add(setP);
    return () => void listeners.delete(setP);
  }, []);
  return p;
}

export const newProfile = (): Profile => ({ name: '', look: structuredClone(DEFAULT_LOOK) });
