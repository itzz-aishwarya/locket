// GitHub Pages lets phones cache the page for up to 10 minutes, and Home Screen apps can hold an old copy
// even longer. When the app opens or comes back to the front, ask for the latest page and reload if it changed.
const current = () => document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]')?.src.split('/').pop();

/** Looks for a newer version of the app and reloads into it (also when you pull to refresh). */
export async function check() {
  try {
    // 'reload' also refreshes the phone's saved copy of the page, so the reload below gets the new one, not the old
    await fetch(import.meta.env.BASE_URL, { cache: 'reload' }).catch(() => null);
    const res = await fetch(`${import.meta.env.BASE_URL}?v=${Date.now()}`, { cache: 'no-store' });
    const latest = (await res.text()).match(/assets\/(index-[\w-]+\.js)/)?.[1];
    const mine = current();
    if (!latest || !mine || latest === mine) return;
    // Reload once per new version; if the old page still comes back, open the page fresh instead of reloading forever.
    let tried = '';
    try { tried = sessionStorage.getItem('locket.updating') ?? ''; sessionStorage.setItem('locket.updating', latest); } catch { /* ignore */ }
    if (tried !== latest) location.reload();
    else location.replace(`${import.meta.env.BASE_URL}?v=${Date.now()}${location.hash}`);
  } catch {
    // Offline: keep playing the version we have.
  }
}

export function watchForUpdates() {
  if (import.meta.env.DEV) return;
  check();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}
