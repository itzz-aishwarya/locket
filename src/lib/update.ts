// GitHub Pages lets phones cache the page for up to 10 minutes, and Home Screen apps can hold an old copy
// even longer. When the app opens or comes back to the front, ask for the latest page and reload if it changed.
const current = () => document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]')?.src.split('/').pop();

async function check() {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}?v=${Date.now()}`, { cache: 'no-store' });
    const latest = (await res.text()).match(/assets\/(index-[\w-]+\.js)/)?.[1];
    const mine = current();
    if (latest && mine && latest !== mine) location.reload();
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
