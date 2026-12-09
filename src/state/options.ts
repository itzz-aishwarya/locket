// Your options from the profile's Me tab (decision 54). Kept on this phone only.
// Music and sound effects arrive in M7; the switches already remember your choice.

export type Options = { music: boolean; sounds: boolean; alerts: boolean };
export const DEFAULT_OPTIONS: Options = { music: true, sounds: true, alerts: true };

const KEY = 'locket.options.v1';

export function getOptions(): Options {
  try {
    return { ...DEFAULT_OPTIONS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Options>) };
  } catch {
    return { ...DEFAULT_OPTIONS };
  }
}

export function saveOptions(o: Options) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    // Private browsing or storage full: the choice lasts for this session only.
  }
}
