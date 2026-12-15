// Doodle Guess (decision 99): one of you draws a word on a tiny pixel canvas, the others race to guess it; everyone
// draws in turn, points for guessing fast and for being guessed. 2–6 of the circle in a live room (live.ts).
import { useEffect, useRef, useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { supabase } from '../../lib/supabase';
import { useCloud } from '../../state/cloud';
import { InvitePicker } from '../../ui/InvitePicker';
import { Header } from '../../ui/wrap/Wrap';
import { takePendingRoom } from '../invite';
import { note, RAISED } from '../memory/bits';
import { applyStroke, COLOURS, newCells, paint } from './Canvas';
import { CANVAS_H, CANVAS_W, cleanRoom, inviteText, newRoom, useOpenRooms } from './live';
import { RoomScreen, RoomView } from './Room';
import type { Room } from './live';

export const META = { id: 'doodle', name: 'Doodle Guess', tagline: 'Draw it, they guess it · up to six of you' };

/** A strawberry doodle for the poster, as the game would store it. */
function sample() {
  const cells = newCells();
  const ell = (cx: number, cy: number, rx: number, ry: number) => { const out: number[] = []; for (let y = 0; y < CANVAS_H; y++) for (let x = 0; x < CANVAS_W; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) out.push(y * CANVAS_W + x); return out; };
  const body = ell(30, 28, 12, 14).filter((i) => Math.floor(i / CANVAS_W) >= 16);
  applyStroke(cells, { cells: body, c: 1 });
  applyStroke(cells, { cells: ell(30, 16, 10, 4), c: 3 });
  applyStroke(cells, { cells: ell(22, 13, 3, 4).concat(ell(30, 11, 3, 5), ell(38, 13, 3, 4)), c: 3 });
  for (const [x, y] of [[24, 24], [33, 23], [28, 31], [36, 30], [31, 37], [24, 33]]) applyStroke(cells, { cells: [y * CANVAS_W + x, y * CANVAS_W + x + 1], c: 2 });
  applyStroke(cells, { cells: [20 * CANVAS_W + 23, 20 * CANVAS_W + 24, 21 * CANVAS_W + 22], c: 8 });
  return cells;
}

/** The poster: a half-finished strawberry on the canvas, guess bubbles popping around it. */
export function Poster() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = cv.current?.getContext('2d'); if (g) paint(g, sample(), 3); }, []);
  const bubbles: [number, number, string, number][] = [[210, 26, 'cherry?', 0], [236, 70, 'apple!', 1.1], [200, 118, 'strawberry!!', 2.2]];
  return (
    <div role="img" aria-label="Doodle Guess: a strawberry being drawn on a pixel canvas while friends guess" style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: 'var(--pink-light)' }}>
      <style>{`.dg-pop { animation: dg-pop 3.3s steps(10) infinite both; } @keyframes dg-pop { 0%, 20% { opacity: 0; transform: translateY(6px); } 30%, 80% { opacity: 1; transform: none; } 90%, 100% { opacity: 0; } } @media (prefers-reduced-motion: reduce) { .dg-pop { animation: none; opacity: 1; } }`}</style>
      <canvas ref={cv} width={CANVAS_W * 3} height={CANVAS_H * 3} style={{ position: 'absolute', left: '14px', top: '36px', width: `${CANVAS_W * 3}px`, height: `${CANVAS_H * 3}px`, imageRendering: 'pixelated', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }} />
      {COLOURS.slice(0, 6).map((c, i) => <span key={c} aria-hidden="true" style={{ position: 'absolute', left: `${14 + i * 24}px`, top: '12px', width: '16px', height: '16px', background: c, boxShadow: 'var(--ring-2)' }} />)}
      {bubbles.map(([x, y, t, d]) => <span key={t} class="dg-pop" aria-hidden="true" style={{ position: 'absolute', left: `${x}px`, top: `${y}px`, padding: '4px 8px', background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 3px 0 0 var(--ink)', fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', animationDelay: `${-d}s` }}>{t}</span>)}
    </div>
  );
}

type View = { v: 'menu' } | { v: 'room'; room: string; host: boolean };

export function Game({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>(() => { const room = takePendingRoom('doodle'); return room ? { v: 'room', room, host: false } : { v: 'menu' }; });
  const mock = import.meta.env.DEV ? new URLSearchParams(location.search).get('mock') : null; // development: ?mock=lobby|pick|draw|guess|between|over shows a made-up room
  const [toast, setToast] = useState('');
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
        {mock && <MockRoom phase={mock} onExit={onExit} say={say} />}
        {!mock && view.v === 'menu' && <Menu onExit={onExit} onRoom={(room, host) => setView({ v: 'room', room, host })} say={say} />}
        {!mock && view.v === 'room' && <RoomScreen key={view.room} room={view.room} host={view.host} onExit={() => setView({ v: 'menu' })} say={say} />}
      </div>
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </div>
  );
}

function Menu({ onExit, onRoom, say }: { onExit: () => void; onRoom: (room: string, host: boolean) => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const online = !!supabase && !!cloud.circle && !!cloud.me;
  const rooms = useOpenRooms();
  const [inviting, setInviting] = useState<string | null>(null);
  const [code, setCode] = useState('');
  return (
    <>
      <Header title="Doodle Guess" sub="Draw it, they guess it" onBack={onExit} backLabel="Back to Games" />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '4px 20px 16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={card}>
          <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>How it goes</h2>
          <p style={{ ...note, margin: '6px 0 12px' }}>One of you picks a word and draws it on the little canvas in 75 seconds; the rest type guesses. Points for guessing fast, and for the drawer when you're guessed. Everyone draws once or twice; most points wins. 2 to 6 of you.</p>
          <button type="button" class="px-btn pink" disabled={!online} onClick={() => { play('tap'); setInviting(newRoom()); }} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Open a room</button>
          {!online && <p style={{ ...note, margin: '10px 0 0' }}>Doodle Guess is live, so it needs the internet and your circle.</p>}
        </div>
        {rooms.length > 0 && (
          <div style={card}>
            <h2 style={{ margin: '0 0 8px', fontSize: '18px', lineHeight: '22px' }}>Rooms open now</h2>
            {rooms.map((r) => (
              <div key={r.room} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 8px 8px 12px', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)', marginBottom: '8px' }}>
                <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: '16px' }}>{r.host}'s room</b><span style={note}>{r.count} of 6 drawing</span></span>
                <button type="button" class="px-btn pink" onClick={() => { play('tap'); onRoom(r.room, false); }} style={{ height: '44px', padding: '0 18px', fontSize: '16px' }}>Join</button>
              </div>
            ))}
          </div>
        )}
        <div style={card}>
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', lineHeight: '22px' }}>Join with a code</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <label class="px-field" style={{ flex: '1 1 auto', height: '44px' }}><input type="text" value={code} placeholder="ABCD" maxLength={4} autoCapitalize="characters" autoComplete="off" onInput={(e) => setCode(cleanRoom((e.target as HTMLInputElement).value))} /></label>
            <button type="button" class="px-btn" disabled={code.length < 4 || !online} onClick={() => { play('tap'); onRoom(code, false); }} style={{ height: '44px', padding: '0 16px', fontSize: '16px' }}>Join</button>
          </div>
        </div>
      </div>
      {inviting && <InvitePicker title="Who do you invite?" text={inviteText(inviting)} onClose={() => setInviting(null)} onSent={(who) => { say(who ? `Invite sent to ${who}!` : "Couldn't post the invite, but friends can still join from Games."); onRoom(inviting, true); }} />}
    </>
  );
}
const card = { background: 'var(--cream)', boxShadow: RAISED, padding: '14px', boxSizing: 'border-box' } as const;

/** Development only: the screens with a made-up room, for screenshots. */
function MockRoom({ phase, onExit, say }: { phase: string; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const me = cloud.me ?? 'me', ids = [me, 'f1', 'f2', 'f3'];
  const drawer = phase === 'guess' ? 'f1' : me;
  const st: Room = {
    room: 'MOCK', status: 'ready', host: true,
    players: ids.map((id, i) => ({ id, name: ['You', 'Pavithra', 'Mira', 'Leo'][i], here: i !== 3, host: i === 0 })),
    board: { round: 1, phase: (phase === 'guess' ? 'draw' : phase) as Room['board']['phase'], players: ids, roundsEach: 2, turn: 2, drawer, options: ['strawberry', 'rocket', 'teapot'], word: 'strawberry', got: phase === 'guess' ? ['f2'] : [], scores: { [me]: 21, f1: 16, f2: 30, f3: 5 }, endsAt: Date.now() + 48_000, seq: 9 },
    feed: [{ id: 'f2', text: '', right: true, turn: 2, at: 1 }, { id: 'f1', text: 'cherry?', right: false, turn: 2, at: 2 }, { id: 'f3', text: 'apple', right: false, turn: 2, at: 3 }],
    react: null,
  };
  const cells = sample();
  const acts = { start() {}, again() {}, setRounds() {}, pick() {}, guess() {}, stroke() {}, clear() {}, react() {} };
  return <RoomView room="MOCK" st={st} acts={acts} cells={cells} version={1} onExit={onExit} say={say} />;
}
