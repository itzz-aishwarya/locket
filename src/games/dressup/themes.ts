// Dress-Up Day's themes: one a day, picked from the date so the whole circle styles the same one.
// Each has a backdrop for the stage (sky → floor) and a colour hint from the outfit palette.
import { COLOURS } from '../../avatar/catalog';
import { isBoy } from '../../ui/theme';

export type Theme = { name: string; blurb: string; sky: [string, string]; floor: string; hint: string[] };

const T = (name: string, blurb: string, sky: [string, string], floor: string, hint: string[]): Theme => ({ name, blurb, sky, floor, hint });

export const THEMES: Theme[] = [
  T('Picnic day', 'Gingham, sunshine and a basket of strawberries.', ['#CFEAF7', '#FFF4D6'], '#A9D58F', ['Butter', 'Rose', 'Mint']),
  T('Moon party', 'Dance under the moon in your dreamiest look.', ['#4E4A86', '#9E8BD0'], '#6F5CA6', ['Lilac', 'Lavender', 'Sky']),
  T('Sakura stroll', 'Petals everywhere: soft pinks and a flower or two.', ['#FFE3EC', '#FCEFF3'], '#F7B9CB', ['Pink', 'Cream', 'Rose']),
  T('Pink everything', 'Hair, eyes, dress… all of it. Pink.', ['#FCDCE6', '#F7B9CB'], '#E98AA8', ['Pink', 'Rose', 'Peach']),
  T('Rainy café', 'Cocoa, cream and a window full of raindrops.', ['#AEBFD2', '#E5DCD3'], '#A07862', ['Cocoa', 'Cream', 'Sage']),
  T('Beach sunset', 'Warm peach skies and a breezy sea.', ['#FFB59A', '#FFE0B8'], '#F2D9A8', ['Peach', 'Sky', 'Butter']),
  T('Royal ball', 'The grandest gown, a crown-worthy entrance.', ['#B9A0E0', '#F2E6FF'], '#DCCBF2', ['Lilac', 'Lavender', 'Pink']),
  T('Cozy pyjamas', 'Soft, sleepy and ready for a story.', ['#5C6FA8', '#C7E3F7'], '#DCCBF2', ['Sky', 'Cream', 'Lavender']),
  T('Strawberry shortcake', 'Berry red, cream frosting, a sweet treat.', ['#FFE8EE', '#FFF6EC'], '#E98AA8', ['Rose', 'Cream', 'Pink']),
  T('Mint chocolate', 'Cool mint with a cocoa swirl.', ['#D8F2E4', '#F4FBF6'], '#A07862', ['Mint', 'Cocoa', 'Cream']),
  T('Garden party', 'Flower crowns and pretty florals on the lawn.', ['#D6EEC6', '#FFF6E0'], '#A9CBA0', ['Sage', 'Pink', 'Butter']),
  T('Sailor day', 'Ahoy! Navy, white and a sea breeze.', ['#A8D4F2', '#E8F5FC'], '#7FA3D1', ['Denim', 'Cream', 'Sky']),
  T('Ballet recital', 'Tutus, tiptoes and a curtsy at the end.', ['#F7D6E6', '#FFF0F5'], '#E5C9B0', ['Pink', 'Lavender', 'Cream']),
  T('Starry night', 'Deep blues sprinkled with tiny stars.', ['#2F3A6E', '#5C7BB8'], '#3E4F8C', ['Denim', 'Lilac', 'Sky']),
  T('Lemonade stand', 'Sunny yellow and fresh as a lemon.', ['#FFF2B0', '#FFFBE6'], '#F2D08A', ['Butter', 'Mint', 'Cream']),
  T('Autumn leaves', 'Ginger, cocoa and crunchy leaves.', ['#F7CFA0', '#FFEBD6'], '#C98A5E', ['Cocoa', 'Peach', 'Butter']),
  T('Snow day', 'Snowflakes, cosy layers and rosy cheeks.', ['#DCEBFA', '#FFFFFF'], '#EAF2FA', ['Cream', 'Sky', 'Lavender']),
  T('Fairy forest', 'Mossy greens, petals and a little magic.', ['#BFE3C9', '#EAF7EC'], '#8FBF8A', ['Sage', 'Mint', 'Lilac']),
  T('Bubblegum pop', 'Bright, bubbly and a bit silly.', ['#FFC6DD', '#C7E3F7'], '#F49AB8', ['Pink', 'Sky', 'Butter']),
  T('Library afternoon', 'Quiet colours, a good book, a cardigan.', ['#E6D5C3', '#FBF4EA'], '#A07862', ['Cocoa', 'Sage', 'Cream']),
  T('Ice-cream parlour', 'Scoops of mint, peach and strawberry.', ['#FFE6EF', '#E8F8EE'], '#FFC9A8', ['Mint', 'Peach', 'Pink']),
  T('Rainbow day', 'Every colour at once, the brighter the better.', ['#FFD6D6', '#D6ECFF'], '#C3E8D2', ['Rose', 'Butter', 'Sky']),
  T('Bakery morning', 'Aprons on, flour everywhere, warm buns.', ['#FFE9C9', '#FFF8EC'], '#E9B87A', ['Butter', 'Cream', 'Cocoa']),
  T('Lavender fields', 'Rows and rows of soft purple.', ['#D9CCF5', '#F4EEFF'], '#B9A0E0', ['Lavender', 'Lilac', 'Sage']),
  T('Mermaid lagoon', 'Sea-glass hair and a shimmering tail.', ['#9FD8D8', '#DDF4F2'], '#7FC4C4', ['Mint', 'Sky', 'Lilac']),
  T('Cherry picking', 'Red cherries, green leaves, a straw basket.', ['#E1F2D4', '#FFF4EE'], '#A9CBA0', ['Rose', 'Sage', 'Cream']),
  T('Birthday party', 'Balloons, cake and your fanciest frock.', ['#FFE3A6', '#FFEFF5'], '#F7B9CB', ['Butter', 'Pink', 'Sky']),
  T("Tea at Grandma's", 'Lace, roses and the best biscuits.', ['#F4E2E6', '#FFF8F2'], '#D8B9A6', ['Cream', 'Rose', 'Sage']),
  T('Spring showers', 'Puddle boots and a sunny umbrella.', ['#BCD9EE', '#F0F8FF'], '#A9D58F', ['Sky', 'Butter', 'Mint']),
  T('Cloud nine', 'Light as a cloud, soft as a dream.', ['#E6EEFF', '#FFFFFF'], '#DCE6F7', ['Cream', 'Sky', 'Lavender']),
];


// the boy theme's wording for the same days (decision 96): the colours and hints stay, the names and blurbs suit a boy
const BOY: [string, string][] = [
  ['Campfire day', 'Flannel, marshmallows and a crackling fire.'], ['Moon mission', 'Suit up for a night on the moon.'],
  ['Forest trek', 'Leaves everywhere: greens and a branch or two.'], ['Blue everything', 'Hair, eyes, outfit… all of it. Blue.'],
  ['Rainy garage', 'Cocoa, grey skies and tools on the bench.'], ['Beach sunset', 'Warm peach skies and a breezy sea.'],
  ['Royal guard', 'The smartest uniform, a crown-worthy entrance.'], ['Cozy pyjamas', 'Soft, sleepy and ready for a story.'],
  ['Pizza night', 'Red sauce, a cheesy grin, a slice of fun.'], ['Mint chocolate', 'Cool mint with a cocoa swirl.'],
  ['Treehouse club', 'Leafy greens and a secret password.'], ["Captain's day", 'Ahoy! Navy, white and a sea breeze.'],
  ['Skate park', 'Decks, kickflips and a bow at the end.'], ['Starry night', 'Deep blues sprinkled with tiny stars.'],
  ['Lemonade stand', 'Sunny yellow and fresh as a lemon.'], ['Autumn leaves', 'Ginger, cocoa and crunchy leaves.'],
  ['Snow day', 'Snowflakes, cosy layers and rosy cheeks.'], ['Dragon forest', 'Mossy greens, scales and a little magic.'],
  ['Arcade pop', 'Bright, loud and a bit silly.'], ['Library afternoon', 'Quiet colours, a good book, a cardigan.'],
  ['Ice-cream parlour', 'Scoops of mint, peach and strawberry.'], ['Rainbow day', 'Every colour at once, the brighter the better.'],
  ['Bakery morning', 'Aprons on, flour everywhere, warm buns.'], ['Lavender fields', 'Rows and rows of soft purple.'],
  ['Shark lagoon', 'Sea-glass hair and a fin or two.'], ['Cherry picking', 'Red cherries, green leaves, a straw basket.'],
  ['Birthday party', 'Balloons, cake and your coolest outfit.'], ["Lunch at Grandpa's", 'Checks, braces and the best biscuits.'],
  ['Spring showers', 'Puddle boots and a sunny umbrella.'], ['Cloud nine', 'Light as a cloud, soft as a dream.'],
];
const themed = (t: Theme, i: number): Theme => (isBoy() && BOY[i] ? { ...t, name: BOY[i][0], blurb: BOY[i][1] } : t);

/** Today on this phone, as 'YYYY-MM-DD' (the same key the other daily games use). */
export const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA');
export const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };

/** The theme for a day: a fixed shuffle (×7 is coprime with 30) so neighbouring days feel different. */
export function themeFor(day: string): Theme {
  const n = Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  const i = (((n * 7) % THEMES.length) + THEMES.length) % THEMES.length;
  return themed(THEMES[i], i);
}

/** A hint colour's swatch (falls back to cream if the palette ever renames it). */
export const hintHex = (name: string) => COLOURS.outfit.find((s) => s.name === name)?.hex ?? '#FFF0D6';
