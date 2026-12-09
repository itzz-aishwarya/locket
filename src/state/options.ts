// Your options from the profile's Me tab (decision 54). Kept on this phone only.
// Plant-ready alerts start off: they only count as on once the phone has allowed notifications.
import { useEffect, useState } from 'preact/hooks';

export type Options = { music: boolean; sounds: boolean; alerts: boolean };
export const DEFAULT_OPTIONS: Options = { music: true, sounds: true, alerts: false };

const KEY = 'locket.options.v1';
const listeners = new Set<(o: Options) => void>();

function read(): Options {
  try {
    return { ...DEFAULT_OPTIONS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Options>) };
  } catch {
    return { ...DEFAULT_OPTIONS };
  }
}
let current = read();
// The switch only shows on when this phone really allows notifications.
if (current.alerts && (typeof Notification === 'undefined' || Notification.permission !== 'granted')) current = { ...current, alerts: false };

export const getOptions = () => current;

export function saveOptions(o: Options) {
  current = o;
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    // Private browsing or storage full: the choice lasts for this session only.
  }
  listeners.forEach((l) => l(current));
}

export function onOptions(cb: (o: Options) => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

export function useOptions() {
  const [o, setO] = useState(current);
  useEffect(() => { setO(current); return onOptions(setO); }, []);
  return o;
}
