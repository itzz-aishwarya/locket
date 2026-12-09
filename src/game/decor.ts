// Garden decorations (Shop → Decor). Each one has its own spot in the garden; friends see them when they visit.
// Frames are in decor.png (32 x 32 art px each, art/gen_decor.py). Spots are world px, bottom-centre.
export type DecorKey = 'pot' | 'lantern' | 'bench' | 'birdbath' | 'arch';
export const DECOR: Record<DecorKey, { name: string; price: number; frame: number; at: [number, number]; front?: boolean }> = {
  pot: { name: 'Flower pot', price: 150, frame: 0, at: [244, 142] },
  lantern: { name: 'Lantern', price: 300, frame: 1, at: [322, 188] },
  bench: { name: 'Bench', price: 600, frame: 2, at: [920, 188] },
  birdbath: { name: 'Birdbath', price: 900, frame: 3, at: [1070, 360] },
  arch: { name: 'Rose arch', price: 1500, frame: 4, at: [408, 330], front: true }, // over the path: you walk under it
};
export const DECOR_KEYS = Object.keys(DECOR) as DecorKey[];
