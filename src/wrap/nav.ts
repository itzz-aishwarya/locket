// Opening Wrap It Up! from elsewhere (a challenge, race or play-together card in Chat): the app listens and switches to the game.
export type WrapStart = { level?: string; challenge?: { msg: number; from: string; thread: string; moves: number }; race?: { room: string; level: string }; coop?: { room: string; level: string } };
let handler: ((s: WrapStart) => void) | null = null;
export const onOpenWrap = (h: (s: WrapStart) => void) => { handler = h; return () => { if (handler === h) handler = null; }; };
export const openWrap = (s: WrapStart = {}) => handler?.(s);
