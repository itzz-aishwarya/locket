// Invites to the small games' live rooms (decision 81). An invite is a group-chat message ending in a tag like
// [join:rally:4K2P]; the chat draws it as a card with a Join button, which opens that game straight into the room.
export type GameInvite = { game: string; room: string };
const TAG = /\s*\[join:(\w+):(\w+)\]\s*$/;
export const inviteTag = (game: string, room: string) => `[join:${game}:${room}]`;
export function readGameInvite(text: string): GameInvite | null {
  const m = TAG.exec(text);
  return m ? { game: m[1], room: m[2] } : null;
}

// Opening a small game straight into a room (from the card in Chat): the app listens, and the game reads its start.
let handler: ((game: string, room: string) => void) | null = null;
export const onOpenGameRoom = (h: (game: string, room: string) => void) => { handler = h; return () => { if (handler === h) handler = null; }; };
export const openGameRoom = (game: string, room: string) => handler?.(game, room);
/** The room a game was opened into (read once by the game when it mounts). */
let pending: GameInvite | null = null;
export const setPendingRoom = (p: GameInvite | null) => { pending = p; };
export function takePendingRoom(game: string): string | null {
  if (!pending || pending.game !== game) return null;
  const r = pending.room; pending = null; return r;
}
