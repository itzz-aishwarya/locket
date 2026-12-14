// What the avatar creator offers (decisions 22 and 24).
export const ITEMS = {
  hair: ['Long', 'Pigtails', 'Curls', 'Space buns', 'Side pony', 'Bob', 'Braids', 'Flower crown', 'Ponytail', 'Wavy', 'Pixie', 'Half up', 'Top bun', 'Hime cut', 'Low pigtails', 'Curly bob'],
  eyes: ['Round', 'Sparkly', 'Sleepy', 'Happy', 'Dot', 'Lashes'],
  outfit: ['Frock', 'Berry frock', 'Petal dress', 'Sailor', 'Princess gown', 'Apron dress', 'Tutu', 'Gingham', 'Pinafore', 'Sundress', 'Kimono', 'Hoodie dress', 'Cardigan', 'Jumper dress', 'Party dress', 'Raincoat', 'Uniform', 'Pyjamas'],
} as const;

export type Swatch = { name: string; hex: string };
const sw = (pairs: [string, string][]): Swatch[] => pairs.map(([name, hex]) => ({ name, hex }));

export const COLOURS = {
  skin: sw([['Tone 1', '#FFF0E6'], ['Tone 2', '#FDE3D0'], ['Tone 3', '#F7D3B8'], ['Tone 4', '#EDBE9C'], ['Tone 5', '#E0A781'], ['Tone 6', '#CF9068'], ['Tone 7', '#B97A52'], ['Tone 8', '#9E6442'], ['Tone 9', '#835036'], ['Tone 10', '#6A3F2B'], ['Tone 11', '#523022'], ['Tone 12', '#3D241A']]),
  hair: sw([['Black', '#2E2226'], ['Espresso', '#5C3B2E'], ['Brown', '#8A5A44'], ['Ginger', '#E0875A'], ['Blonde', '#F2D08A'], ['Peach', '#FFC9A8'], ['Pink', '#F7B9CB'], ['Rose', '#E98AA8'], ['Lavender', '#DCCBF2'], ['Mint', '#C3E8D2'], ['Sky', '#C7E3F7'], ['Cream', '#FFF0D6'], ['Auburn', '#B4523A'], ['Platinum', '#F3EEE2'], ['Silver', '#C9CDD6'], ['Teal', '#7FC4C4'], ['Violet', '#9B7BD6'], ['Coral', '#F2917E']]),
  eyes: sw([['Brown', '#6B4632'], ['Dark brown', '#3E2A22'], ['Hazel', '#9A7B3E'], ['Green', '#5E9C6A'], ['Blue', '#5C86C4'], ['Grey', '#7D8592'], ['Violet', '#8E6CC4'], ['Pink', '#D9799B'], ['Black', '#2E2226'], ['Amber', '#C98A2E'], ['Teal', '#3E9A9A'], ['Rose', '#B85C7A'], ['Gold', '#E0B04A'], ['Lilac', '#B9A3E8'], ['Mint', '#7CC7A1'], ['Navy', '#2F3B5C'], ['Ruby', '#C94E5E'], ['Copper', '#B86B3F']]),
  outfit: sw([['Pink', '#F7B9CB'], ['Rose', '#E98AA8'], ['Peach', '#FFC9A8'], ['Butter', '#FFE6A1'], ['Mint', '#C3E8D2'], ['Sage', '#A9CBA0'], ['Sky', '#C7E3F7'], ['Denim', '#7FA3D1'], ['Lavender', '#DCCBF2'], ['Lilac', '#B9A0E0'], ['Cream', '#FFF0D6'], ['Cocoa', '#A07862'], ['Red', '#E8536A'], ['Navy', '#55658A'], ['Teal', '#7FC4C4'], ['Coral', '#FF9A8A'], ['Plum', '#9A6AA8'], ['Snow', '#F8F8FF']]),
};

/** Boys (decision 92): the same body, eyes and colours, with their own hair styles and outfits. */
export const BOY_ITEMS = {
  hair: ['Short', 'Spiky', 'Side part', 'Curly top', 'Mop', 'Cap'],
  eyes: ITEMS.eyes,
  outfit: ['Tee & shorts', 'Hoodie', 'Overalls', 'Striped tee', 'Polo', 'Jacket'],
} as const;
export type Body = 'girl' | 'boy';
export type Items = { hair: readonly string[]; eyes: readonly string[]; outfit: readonly string[] };
/** The styles a look can pick from: a girl's or a boy's. */
export const itemsFor = (body?: Body): Items => (body === 'boy' ? BOY_ITEMS : ITEMS);

/** A player's look: style and colour indices into itemsFor(body) and COLOURS. Skin is colour only; no body means girl. */
export type Look = {
  body?: Body;
  skin: { color: number };
  hair: { style: number; color: number };
  eyes: { style: number; color: number };
  outfit: { style: number; color: number };
};

export const DEFAULT_LOOK: Look = {
  skin: { color: 3 },
  hair: { style: 1, color: 6 },
  eyes: { style: 1, color: 0 },
  outfit: { style: 0, color: 4 },
};
/** The same look as a girl or a boy: hair and outfit styles start over (the other set's indices mean nothing), colours stay. */
export function withBody(look: Look, body: Body): Look {
  if ((look.body ?? 'girl') === body) return look;
  const hair = body === 'boy' ? 0 : 1, hairColor = body === 'boy' && (look.hair.color === 6 || look.hair.color === 7) ? 1 : look.hair.color; // pink pigtails → espresso crop
  return { ...look, body, hair: { style: hair, color: hairColor }, outfit: { style: 0, color: look.outfit.color } };
}

// Every colour slot an avatar can paint, in drawing order.
export const SLOTS = ['h1', 'h2', 'h3', 'h4', 's1', 's2', 's3', 's4', 'o1', 'o2', 'o3', 'o4', 'c1', 'c2', 'c3', 'c4', 'r1', 'r2', 'r3', 'r4', 'K', 'W', 'E', 'F', 'b', 'm', 'g', 'L', 'l', 'R', 'Y'] as const;
export type Slot = (typeof SLOTS)[number];
