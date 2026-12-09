import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

// Local development stays off the real server unless the address has ?cloud (so tests don't join the real circle).
const useServer = !import.meta.env.DEV || new URLSearchParams(location.search).has('cloud');
export const supabase = url && key && useServer ? createClient(url, key) : null;

/** True when the Supabase project answers with our publishable key. */
export async function checkServer(): Promise<boolean> {
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/auth/v1/health`, { headers: { apikey: key } });
    return res.ok;
  } catch {
    return false;
  }
}
