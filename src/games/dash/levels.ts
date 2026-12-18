// Star Dash's 32 levels (8 worlds × 4; the 4th of each world is its boss) follow Super Mario Bros.' 32 (decision 111),
// as text maps 12 tiles tall (rows 0–11; outdoors the floor's top is row 10, in castles and over water row 9).
// 1-1 is smb11.json (games/dash/smb11.py, decision 109); the other 31 are smb_levels.json, written by games/dash/smb_all.py:
// 14 converted from TheVGLC's maps of the original levels, 17 designed in their spirit. A boss level ends in the arena below.
//   #  ground (autotiled)       =  floating platform (solid)    -  jump-through platform    B  block
//   ?  gift: a heart            W  gift: fairy wand             U  gift: umbrella           +  gift: an extra life-heart
//   *  gift: Star Shot (throw stars with SHOOT)                 H  the castle at the finish (its left edge)
//   ^  thorns                   ~  jam / syrup / tea / pond     h  heart                    L  golden locket
//   b  flier (bee)   l  walker (lemon)   f  hopper (frog) — drawn as each world's own creature, see SKIN
//   C  checkpoint   G  goal flag   P  start   K  the boss arena starts here
//   decor: t tuft  o flower  d small  T tall  D big  S signpost  F fence  u bush
import type { World } from './assets';
import type { LevelDef } from './engine';
import SMB11 from './smb11.json';
import SMB from './smb_levels.json';

/** A bottom-aligned piece of map 12 rows tall, padded on the right (ground and liquid rows continue). */
function chunk(s: string): string[] {
  const lines = s.split('\n').map((l) => l.trim()).filter(Boolean);
  while (lines.length < 12) lines.unshift('');
  const w = Math.max(...lines.map((l) => l.length));
  return lines.map((l) => l + (/[#~]$/.test(l) ? l[l.length - 1] : '.').repeat(w - l.length));
}

// the boss arena (decision 88): K where the fight starts, ledges to jump from, then the flag and the castle
const ARENA = chunk(`
    K...........................
    ............................
    ............................
    ............................
    ............................
    ..===..................===..
    ............................
    .......----......----.......
    .T....d.......G......H....T.
    ############################
    ############################
    ############################`);

/** Each world's boss: one fight (engine.ts), eight looks and names; the later worlds take more hits. */
const BOSS: Record<World, { name: string; hp: number }> = {
  candy: { name: 'Cranky Cloud', hp: 3 }, berry: { name: 'Grumpy Frog King', hp: 3 }, tea: { name: 'Steamy Teapot', hp: 4 }, moon: { name: 'Sleepy Moon', hp: 4 },
  sky: { name: 'Thunder Cloud', hp: 4 }, jungle: { name: 'Swamp King', hp: 4 }, cove: { name: 'The Kraken', hp: 5 }, forest: { name: 'Night Moon', hp: 5 },
};
export const levelName = (l: LevelDef) => l.name;
export const bossName = (l: LevelDef) => l.boss?.name ?? '';

const MAPS = SMB as Record<string, string[]>;

/** A level from smb_levels.json; the 4th of each world gets its boss and the arena. */
function level(world: World, n: number, name: string, par?: number): LevelDef {
  const id = `${world}-${n}`, src = MAPS[id];
  if (!src) throw new Error(`no map for ${id}`);
  const boss = n === 4 ? { ...BOSS[world] } : undefined;
  const map = boss ? src.map((r, i) => r + ARENA[i]) : src;
  // par: a brisk run through the level (about 1.5 tiles a second slower than flat out), or the fight for a boss
  const p = par ?? Math.round(map[0].length / 5.2) + (boss ? 30 : 6);
  return { id, world, name, par: p, map, boss };
}

// Super Mario Bros.' worlds 1-8 in Star Dash's eight worlds: each x-1 to x-3 is the original level (TheVGLC) or, where
// no map of the original exists, designed in its spirit; each x-4 is a castle, then the boss
export const LEVELS: LevelDef[] = [
  // ---- World 1 · Candy Clouds ----
  // 1-1 is Super Mario Bros' World 1-1 (decision 109), converted from feresr/super-mario-bros by games/dash/smb11.py
  { id: 'candy-1', world: 'candy', name: 'Classic Road', par: 50, map: SMB11 as string[] },
  level('candy', 2, 'Lemon Lane'), // 1-2 underground (original)
  level('candy', 3, 'Syrup Skips'), // 1-3 tree tops (original)
  level('candy', 4, 'Cranky Cloud'), // 1-4 castle (designed)
  // ---- World 2 · Strawberry Fields ----
  level('berry', 1, 'Froggy Meadow'), // 2-1 (original)
  level('berry', 2, 'Jam Jumps'), // 2-2 underwater, here hops over jam (designed)
  level('berry', 3, 'Buzzy Berries'), // 2-3 bridges and leaping fliers (designed)
  level('berry', 4, 'Grumpy Frog King'), // 2-4 castle (designed)
  // ---- World 3 · Teacup Town ----
  level('tea', 1, 'Tea Party Trail'), // 3-1 (original)
  level('tea', 2, 'Sugar Cube Steps'), // 3-2 overworld (designed)
  level('tea', 3, 'Steamy Spouts'), // 3-3 tree tops (original)
  level('tea', 4, 'Steamy Teapot'), // 3-4 castle (designed)
  // ---- World 4 · Moonlit Garden ----
  level('moon', 1, 'Moonbeam Path'), // 4-1 (original)
  level('moon', 2, 'Firefly Falls'), // 4-2 underground (original)
  level('moon', 3, 'Starlit Steps'), // 4-3 tree tops (designed)
  level('moon', 4, 'Sleepy Moon'), // 4-4 castle maze (designed)
  // ---- World 5 · Sky Base ----
  level('sky', 1, 'Launch Pad'), // 5-1 (original)
  level('sky', 2, 'Robot Row'), // 5-2 overworld (designed)
  level('sky', 3, 'Plasma Pools'), // 5-3 tree tops (original)
  level('sky', 4, 'Thunder Cloud'), // 5-4 castle (designed)
  // ---- World 6 · Jungle ----
  level('jungle', 1, 'Vine Valley'), // 6-1 (original)
  level('jungle', 2, 'Swamp Hops'), // 6-2 (original)
  level('jungle', 3, 'Fly Trap'), // 6-3 tree tops (original)
  level('jungle', 4, 'Swamp King'), // 6-4 castle (designed)
  // ---- World 7 · Pirate Cove ----
  level('cove', 1, 'Shipwreck Shore'), // 7-1 (original)
  level('cove', 2, 'Rope Bridge Run'), // 7-2 underwater, here hops over the sea (designed)
  level('cove', 3, 'Urchin Rocks'), // 7-3 bridges and leaping fliers (designed)
  level('cove', 4, 'The Kraken'), // 7-4 castle maze (designed)
  // ---- World 8 · Night Forest ----
  level('forest', 1, 'Moonlit Trail'), // 8-1 (original)
  level('forest', 2, 'Firefly Hollow'), // 8-2 overworld (designed)
  level('forest', 3, 'Starlit Climb'), // 8-3 the fortress walls (designed)
  level('forest', 4, 'Night Moon'), // 8-4 the last castle (designed)
];

export const levelIndex = (id: string) => LEVELS.findIndex((l) => l.id === id);
