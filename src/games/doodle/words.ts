// Doodle Guess's words: cosy things everyone in the circle knows, easy enough to draw in a minute on a tiny canvas.
export const WORDS: string[] = [
  'strawberry', 'cupcake', 'teapot', 'rainbow', 'umbrella', 'rocket', 'robot', 'dinosaur', 'pirate ship', 'treasure chest',
  'cat', 'dog', 'bunny', 'frog', 'bee', 'butterfly', 'snail', 'owl', 'penguin', 'whale', 'shark', 'octopus', 'crab', 'duck',
  'sun', 'moon', 'star', 'cloud', 'lightning', 'snowman', 'volcano', 'mountain', 'island', 'waterfall', 'campfire', 'tent',
  'ice cream', 'pizza', 'burger', 'donut', 'cookie', 'lollipop', 'candy cane', 'banana', 'watermelon', 'pineapple', 'carrot', 'mushroom',
  'guitar', 'drum', 'piano', 'headphones', 'camera', 'balloon', 'kite', 'skateboard', 'bicycle', 'car', 'bus', 'train', 'aeroplane', 'hot air balloon',
  'castle', 'lighthouse', 'windmill', 'bridge', 'house', 'igloo', 'treehouse', 'tower',
  'crown', 'ring', 'key', 'lock', 'bell', 'candle', 'lamp', 'clock', 'book', 'pencil', 'scissors', 'glasses', 'hat', 'boot', 'sock', 'mitten', 'scarf',
  'flower', 'tulip', 'sunflower', 'cactus', 'tree', 'palm tree', 'leaf', 'apple', 'cherry', 'pumpkin',
  'heart', 'gift', 'envelope', 'trophy', 'medal', 'flag', 'anchor', 'sailboat', 'surfboard', 'football', 'basketball', 'tennis racket',
  'ghost', 'dragon', 'unicorn', 'fairy', 'wizard hat', 'magic wand', 'alien', 'UFO', 'planet', 'satellite', 'telescope',
  'fish', 'turtle', 'elephant', 'giraffe', 'lion', 'monkey', 'panda', 'koala', 'fox', 'hedgehog', 'spider', 'ladybird', 'dragonfly',
  'teacup', 'kettle', 'toaster', 'fridge', 'bathtub', 'bed', 'chair', 'ladder', 'bucket', 'broom', 'hammer', 'paintbrush',
];

/** Three words to choose from, none repeated within a game (`used`). */
export function pickWords(used: Set<string>, rnd = Math.random): string[] {
  const pool = WORDS.filter((w) => !used.has(w));
  const out: string[] = [];
  while (out.length < 3 && pool.length) {
    const i = Math.floor(rnd() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

/** Is a guess right? Case, spaces and trailing s are forgiven ("Strawberries" counts for strawberry). */
export function matches(guess: string, word: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/(ies|es|s)$/, (m) => (m === 'ies' ? 'y' : ''));
  const g = norm(guess), w = norm(word);
  return g === w || g === w.replace(/(ies|es|s)$/, '') || g + 's' === w;
}
