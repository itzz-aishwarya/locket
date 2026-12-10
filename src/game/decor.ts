// Garden decorations (Shop → Decor). Each one has its own spot in the garden; friends see them when they visit.
// Frames are in decor.png (32 x 32 art px each, art/gen_decor.py). Spots are world px, bottom-centre.
export type DecorKey = 'pot' | 'lantern' | 'bench' | 'birdbath' | 'arch';
export const DECOR: Record<DecorKey, { name: string; price: number; frame: number; at: [number, number] }> = {
  pot: { name: 'Flower pot', price: 150, frame: 0, at: [152, 220] },
  lantern: { name: 'Lantern', price: 300, frame: 1, at: [36, 250] },
  bench: { name: 'Bench', price: 600, frame: 2, at: [208, 760] },
  birdbath: { name: 'Birdbath', price: 900, frame: 3, at: [112, 740] },
  arch: { name: 'Rose arch', price: 1500, frame: 4, at: [189, 268] }, // a gate over the path to the plots: only its posts are solid
};
export const DECOR_KEYS = Object.keys(DECOR) as DecorKey[];
