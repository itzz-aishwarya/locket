// The small games in the Games tab (decision 78). Each lives in its own folder with the same three exports:
// META (id, name, tagline), Poster (its 350 × 200 card art) and Game (the full screen, with Back to the Games tab).
import type { FunctionComponent } from 'preact';
import * as blast from './blast';
import * as bounce from './bounce';
import * as dash from './dash';
import * as doodle from './doodle';
import * as dressup from './dressup';
import * as match from './match';
import * as memory from './memory';
import * as petals from './petals';
import * as rally from './rally';
import * as snake from './snake';

export type Meta = { id: string; name: string; tagline: string; isNew?: boolean }; // isNew: listed first on the Games tab with a NEW badge
export type MiniGame = { META: Meta; Poster: FunctionComponent; Game: FunctionComponent<{ onExit: () => void }> };
export const metaName = (m: Meta) => m.name;
export const metaTagline = (m: Meta) => m.tagline;
export const MINI_GAMES: MiniGame[] = [blast, bounce, dash, rally, doodle, snake, dressup, match, petals, memory];
export const miniGame = (id: string) => MINI_GAMES.find((g) => g.META.id === id) ?? null;
