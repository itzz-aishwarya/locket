// The small games in the Games tab (decision 78). Each lives in its own folder with the same three exports:
// META (id, name, tagline), Poster (its 350 × 200 card art) and Game (the full screen, with Back to the Games tab).
import type { FunctionComponent } from 'preact';
import * as dash from './dash';
import * as dressup from './dressup';
import * as match from './match';
import * as memory from './memory';
import * as petals from './petals';
import * as rally from './rally';

export type MiniGame = { META: { id: string; name: string; tagline: string }; Poster: FunctionComponent; Game: FunctionComponent<{ onExit: () => void }> };
export const MINI_GAMES: MiniGame[] = [dash, rally, dressup, match, petals, memory];
export const miniGame = (id: string) => MINI_GAMES.find((g) => g.META.id === id) ?? null;
