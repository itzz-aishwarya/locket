// Messages between the garden (Phaser) and the menus (Preact).
type Events = {
  toast: string;
  unlockAsk: number; // plot index the player wants to unlock
  openShop: 'sell' | 'seeds';
  pickSeed: number; // an empty plot: choose which of your seeds to plant there
  careCounts: { harvest: number; water: number; bugs: number }; // how many plots want each job (the "do all" buttons)
  careAll: 'harvest' | 'water' | 'bugs'; // do that job on every plot that wants it, one after another
  cropFly: { x: number; y: number; crop: string; delay: number }; // stage coords where a picked crop starts
  pause: boolean; // true while the app shows something other than the garden (it stops running)
  visit: { state: import('../state/game').Game; look: import('../avatar/catalog').Look; name: string } | null; // null = back home
};
type Handler<K extends keyof Events> = (v: Events[K]) => void;
const handlers: { [K in keyof Events]?: Set<Handler<K>> } = {};

export function emit<K extends keyof Events>(k: K, v: Events[K]) {
  (handlers[k] as Set<Handler<K>> | undefined)?.forEach((h) => h(v));
}
export function on<K extends keyof Events>(k: K, h: Handler<K>) {
  ((handlers[k] ??= new Set() as never) as Set<Handler<K>>).add(h);
  return () => void (handlers[k] as Set<Handler<K>>).delete(h);
}
