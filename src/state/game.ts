// The player's garden: coins, plots, seeds, basket and the daily gift. Saved on the device (moves to the server in M5).
import { useEffect, useState } from 'preact/hooks';
import { PLOT_PRICES } from '../constants';
import { CROPS, type CropKey, SHOP_KEYS, stageAt } from '../game/crops';
import { DECOR, type DecorKey } from '../game/decor';

export type Need = 'water' | 'bugs';
export type Plot = {
  crop: CropKey;
  readyAt: number; // the timer runs whether or not the plant is helped (decision 40)
  need: Need | null; // what the plant is asking for right now
  asked: boolean; // each crop asks once, around sprouting
  ask: Need; // what it will ask for
  bonus: boolean; // helped → +1 crop at harvest (decision 52)
  wet: boolean;
};
export type Bag = Partial<Record<CropKey, number>>;
export type Game = {
  v: 1;
  coins: number;
  unlocked: boolean[];
  plots: (Plot | null)[];
  seeds: Bag;
  owned: Partial<Record<CropKey, boolean>>;
  bag: Bag;
  earned: number; // coins from selling (weekly leaderboard, M6)
  harvests: number;
  plantCount: number;
  gift: { next: number; last: string | null; welcomed: boolean };
  decor: string[];
  week: { key: string; earned: number; harvests: number }; // weekly leaderboard (decision 20): sales only, plots harvested
  xp: number; // garden level (decision 76): harvests and caring give XP; each level pays out coins
  updatedAt: number; // last local change, so the newer copy wins when syncing with the server
};

/** Monday of this week (local time), e.g. "2026-12-07". Weekly totals reset when it changes. */
export function weekKey(d = new Date()) {
  const m = new Date(d);
  m.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return m.toLocaleDateString('en-CA');
}
const thisWeek = (g: Game) => (g.week?.key === weekKey() ? g.week : { key: weekKey(), earned: 0, harvests: 0 });
export const weekTotals = (g: Game) => thisWeek(g);

const KEY = 'locket.game.v1';
const fresh = (): Game => ({
  v: 1,
  coins: 0,
  unlocked: PLOT_PRICES.map((p) => p === 0),
  plots: PLOT_PRICES.map(() => null),
  seeds: {},
  owned: Object.fromEntries(SHOP_KEYS.filter((k) => !CROPS[k].unlock).map((k) => [k, true])),
  bag: {},
  earned: 0,
  harvests: 0,
  plantCount: 0,
  gift: { next: 0, last: null, welcomed: false },
  decor: [],
  week: { key: weekKey(), earned: 0, harvests: 0 },
  xp: 0,
  updatedAt: 0,
});

function read(): Game {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return withCurrentTimes({ ...fresh(), ...(JSON.parse(raw) as Game) });
  } catch { /* fall through */ }
  return fresh();
}

/** Crops planted before the faster grow times (decision 58) finish no later than they would if planted now. */
export function withCurrentTimes(g: Game): Game {
  const now = Date.now();
  if (!g.plots.some((p) => p && p.readyAt > now + CROPS[p.crop].ms)) return g;
  return { ...g, plots: g.plots.map((p) => (p && p.readyAt > now + CROPS[p.crop].ms ? { ...p, readyAt: now + CROPS[p.crop].ms } : p)) };
}

let game: Game = read();
const listeners = new Set<(g: Game) => void>();

export const getGame = () => game;
/** Replaces the whole garden. `fromServer` keeps the server's timestamp instead of marking a local change. */
export function setGame(next: Game, fromServer = false) {
  game = fromServer ? withCurrentTimes(next) : { ...next, updatedAt: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(game)); } catch { /* keep in memory */ }
  listeners.forEach((l) => l(game));
}
const update = (fn: (g: Game) => Game) => setGame(fn(structuredClone(game)));

export function onGame(cb: (g: Game) => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
export function useGame() {
  const [g, setG] = useState(game);
  useEffect(() => { setG(game); listeners.add(setG); return () => void listeners.delete(setG); }, []);
  return g;
}
export function resetGame() {
  setGame(fresh());
}

// ---------- daily gift (decision 33) ----------
export type GiftDay = { amount: string; icon: { kind: 'coin' | 'packet' | 'pot'; crop?: CropKey }; label: string };
export const giftDays = (welcomed: boolean): GiftDay[] => [
  { amount: welcomed ? '100' : '1000', icon: { kind: 'coin' }, label: welcomed ? '100 coins' : '1000 coins, your one-time welcome gift' },
  { amount: '×3', icon: { kind: 'packet', crop: 'rose' }, label: '3 packets of rose seeds' },
  { amount: '150', icon: { kind: 'coin' }, label: '150 coins' },
  { amount: '×5', icon: { kind: 'packet', crop: 'strawberry' }, label: '5 packets of strawberry seeds' },
  { amount: 'Pot', icon: { kind: 'pot' }, label: 'a flower pot decoration' },
  { amount: '200', icon: { kind: 'coin' }, label: '200 coins' },
  { amount: 'Gift', icon: { kind: 'packet', crop: 'golden' }, label: 'a special seed packet' },
];
const SPECIALS: CropKey[] = ['golden', 'tulip', 'moon'];
const today = () => new Date().toLocaleDateString('en-CA'); // yyyy-mm-dd, local time

export const giftWaiting = (g: Game) => g.gift.last !== today();

/** Claims today's gift. Missing days never resets you: the streak simply continues. Returns coins added. */
export function claimGift() {
  let coins = 0;
  update((g) => {
    if (!giftWaiting(g)) return g;
    const day = g.gift.next;
    if (day === 0) coins = g.gift.welcomed ? 100 : 1000;
    if (day === 2) coins = 150;
    if (day === 5) coins = 200;
    if (day === 1) g.seeds.rose = (g.seeds.rose ?? 0) + 3;
    if (day === 3) g.seeds.strawberry = (g.seeds.strawberry ?? 0) + 5;
    if (day === 4) { if (g.decor.includes('pot')) coins = DECOR.pot.price; else g.decor.push('pot'); } // already have one: its price instead
    if (day === 6) {
      const special = SPECIALS[Math.floor(Date.now() / (7 * 86_400_000)) % SPECIALS.length]; // rotates weekly
      g.seeds[special] = (g.seeds[special] ?? 0) + 1;
    }
    g.coins += coins;
    if (day === 0) g.gift.welcomed = true;
    g.gift.next = (day + 1) % 7;
    g.gift.last = today();
    return g;
  });
  return coins;
}

// ---------- plots ----------
export const nextLockedPlot = (g: Game) => g.unlocked.findIndex((u) => !u);

export function unlockPlot(i: number) {
  if (nextLockedPlot(game) !== i || game.coins < PLOT_PRICES[i]) return false;
  update((g) => { g.coins -= PLOT_PRICES[i]; g.unlocked[i] = true; return g; });
  return true;
}

export function plant(i: number, crop: CropKey) {
  if (!game.unlocked[i] || game.plots[i] || !(game.seeds[crop] ?? 0)) return false;
  update((g) => {
    g.seeds[crop] = (g.seeds[crop] ?? 0) - 1;
    g.plantCount += 1;
    g.plots[i] = { crop, readyAt: Date.now() + CROPS[crop].ms, need: null, asked: false, ask: g.plantCount % 2 ? 'water' : 'bugs', bonus: false, wet: false };
    return g;
  });
  return true;
}

/** Each growing crop asks for help once, around sprouting. Called by the game every second. */
export function tickNeeds(now = Date.now()) {
  const changes: number[] = [];
  game.plots.forEach((p, i) => {
    if (!p) return;
    const stage = stageAt(p.crop, p.readyAt, now);
    if (stage >= 1 && stage < 3 && !p.asked) changes.push(i);
    if (stage >= 3 && p.need) changes.push(i);
  });
  if (!changes.length) return;
  update((g) => {
    for (const i of changes) {
      const p = g.plots[i]!;
      if (stageAt(p.crop, p.readyAt, now) >= 3) p.need = null; // ripe plants are fine again
      else { p.need = p.ask; p.asked = true; }
    }
    return g;
  });
}

export function helped(i: number, kind: Need) {
  update((g) => {
    const p = g.plots[i];
    if (p && p.need === kind) { p.need = null; p.bonus = true; p.wet = kind === 'water'; gain(g, CARE_XP); }
    return g;
  });
}

// ---------- garden level (decision 76) ----------
// Level L starts at 20·L·(L−1) XP (2 at 40, 3 at 120, 4 at 240…). A harvest gives a 15th of what the plot sells for
// (strawberries 10, sunflowers 200) and caring for a plant 5. Each new level pays 100 coins × the level.
const CARE_XP = 5;
export const levelStart = (level: number) => 20 * level * (level - 1);
export const levelOf = (xp: number) => { let l = 1; while (xp >= levelStart(l + 1)) l++; return l; };
export const harvestXp = (crop: CropKey) => Math.round((CROPS[crop].sell * 9) / 15);
export const levelReward = (level: number) => 100 * level;
const levelUps = new Set<(level: number, coins: number) => void>();
/** Called once for each level reached (the garden shows a celebration). */
export function onLevelUp(cb: (level: number, coins: number) => void) { levelUps.add(cb); return () => void levelUps.delete(cb); }
function gain(g: Game, xp: number) {
  const before = levelOf(g.xp ?? 0);
  g.xp = (g.xp ?? 0) + xp;
  for (let l = before + 1; l <= levelOf(g.xp); l++) {
    g.coins += levelReward(l);
    const level = l;
    setTimeout(() => levelUps.forEach((cb) => cb(level, levelReward(level))), 0);
  }
}

/** Adds one picked row (3 crops, or 4 with the caring bonus on the last row) to the basket. */
export function addToBag(crop: CropKey, n: number) {
  update((g) => { g.bag[crop] = (g.bag[crop] ?? 0) + n; return g; });
}
/** The plot is picked: it's empty again, or replanted straight away with the same seed if you have a packet
 *  (decision 76). Returns what was replanted, if anything. */
export function finishHarvest(i: number): CropKey | null {
  let again: CropKey | null = null;
  update((g) => {
    const crop = g.plots[i]?.crop;
    g.plots[i] = null; g.harvests += 1; g.week = thisWeek(g); g.week.harvests += 1;
    if (crop) gain(g, harvestXp(crop));
    if (crop && (g.seeds[crop] ?? 0) > 0) {
      g.seeds[crop] = (g.seeds[crop] ?? 0) - 1;
      g.plantCount += 1;
      g.plots[i] = { crop, readyAt: Date.now() + CROPS[crop].ms, need: null, asked: false, ask: g.plantCount % 2 ? 'water' : 'bugs', bonus: false, wet: false };
      again = crop;
    }
    return g;
  });
  return again;
}

// ---------- shop (decision 45) ----------
export const bagCount = (g: Game) => Object.values(g.bag).reduce((a, n) => a + (n ?? 0), 0);
export const bagValue = (g: Game, keys = Object.keys(g.bag) as CropKey[]) => keys.reduce((a, k) => a + (g.bag[k] ?? 0) * CROPS[k].sell, 0);

export function sell(keys: CropKey[]) {
  const total = bagValue(game, keys);
  if (!total) return 0;
  update((g) => { keys.forEach((k) => delete g.bag[k]); g.coins += total; g.earned += total; g.week = thisWeek(g); g.week.earned += total; return g; });
  return total;
}
export function buySeed(k: CropKey) {
  const price = CROPS[k].pack ?? 0;
  if (!game.owned[k] || game.coins < price) return false;
  update((g) => { g.coins -= price; g.seeds[k] = (g.seeds[k] ?? 0) + 1; return g; });
  return true;
}
export function unlockSeed(k: CropKey) {
  const price = CROPS[k].unlock ?? 0;
  if (game.owned[k] || game.coins < price) return false;
  update((g) => { g.coins -= price; g.owned[k] = true; return g; });
  return true;
}

/** Decorations (Shop → Decor): each is bought once and shows in its spot in the garden. */
export function buyDecor(k: DecorKey) {
  const price = DECOR[k].price;
  if (game.decor.includes(k) || game.coins < price) return false;
  update((g) => { g.coins -= price; g.decor.push(k); return g; });
  return true;
}
