// Copies the generated sprites from art/ into public/assets/ so the app can load them.
// Run after re-generating any art: npm run art:sync
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const from = 'art';
const to = join('public', 'assets');
mkdirSync(to, { recursive: true });
const pngs = readdirSync(from).filter((f) => f.endsWith('.png'));
for (const f of pngs) copyFileSync(join(from, f), join(to, f));
console.log(`Copied ${pngs.length} sprites to ${to}`);
