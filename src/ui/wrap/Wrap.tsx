// Wrap It Up! (decisions 71–73): the game's screens. Home has two tabs, Solo (the five worlds' levels) and With friends (the
// Daily gift with the circle's results, the live race, playing together and challenges friends sent). Playing a level:
// moves, par and gifts wrapped at the top, the board in the middle (tap to walk there; push by tapping a gift next to you or swiping),
// Undo and Restart below; arrow buttons are an option (the arrow at the top right).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { play } from '../../lib/sound';
import { getCloud, type Member, sendMessage, useCloud } from '../../state/cloud';
import { isBoy } from '../theme';
import { useProfile } from '../../state/profile';
import { type Challenge, dailyBoard, type DailyRow, myChallenges, submitDaily, submitProgress } from '../../wrap/cloud';
import {
  ALL_LEVELS, best, challengeText, levelsDone, dailyFor, type Dir, isOpen, levelById, load, markChallengeDone, markPosted, move, type Puzzle, record, solved, stars,
  starsFor, today, totalStars, undo, walkPath, wasPosted, worldOf, worldOpen, WORLDS, wrapped,
  dailyName, gameName, thingName, words, worldName,
} from '../../wrap/engine';
import type { WrapStart } from '../../wrap/nav';
import { ICONS, Loader, PixelIcon } from '../icons';
import { Board, boardSize, CELL, PAD } from './Board';
import { CoopScreen } from './Coop';
import { Leaderboard } from './Leaderboard';
import { LevelPicker, RaceScreen } from './Race';
import { coopText } from '../../wrap/coop';
import { inviteText, newRoom, useOpenRaces } from '../../wrap/race';
import { InvitePicker } from '../InvitePicker';

export const NAME = 'Wrap It Up!'; // the girls' name; gameName() gives this phone's
const INK = 'var(--ink)';
const R2 = 'var(--ring-2)';
const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
const ink = { X: INK };
export const G = {
  back: ['...XX', '..XX.', '.XX..', 'XX...', '.XX..', '..XX.', '...XX'],
  undo: ['..X....', '.XX....', 'XXXXXX.', '.XX...X', '..X...X', '......X', '..XXXX.'],
  restart: ['..XXXX.', '.X....X', 'X......', 'X.....X', 'X....XX', '.X..XXX', '..XX...'],
  arrow: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '..XXX..', '..XXX..', '..XXX..'],
  star: ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'],
  trophy: ['XXXXXXX', 'XYYCYYX', '.XYYYX.', '..XYX..', '...X...', '..XXX..', '.XXXXX.'],
};
const Star = ({ on = true, px = 3 }: { on?: boolean; px?: number }) => <PixelIcon grid={G.star} colours={{ 1: on ? '#F2C46B' : 'var(--shade-3)', 2: on ? '#FFFFFF' : 'var(--shade-3)' }} px={px} />;
export const Stars = ({ n, px = 3, gap = 4 }: { n: number; px?: number; gap?: number }) => (
  <span role="img" aria-label={`${n} of 3 stars`} style={{ display: 'flex', gap: `${gap}px` }}>{[0, 1, 2].map((i) => <Star key={i} on={i < n} px={px} />)}</span>
);
const Face = ({ look, size }: { look?: Member['look']; size: number }) => (
  <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: R2 }}>{look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}</span>
);

export function Header({ title, sub, onBack, right, backLabel = 'Back' }: { title: string; sub?: string; onBack: () => void; right?: preact.ComponentChildren; backLabel?: string }) {
  return (
    <div style={{ flex: 'none', height: '64px', display: 'flex', alignItems: 'center', gap: '12px', padding: '0 20px' }}>
      <button type="button" class="px-icon-btn" aria-label={backLabel} onClick={onBack} style={{ width: '44px', height: '44px' }}><PixelIcon grid={G.back} colours={ink} px={3} /></button>
      <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <h1 style={{ margin: 0, fontSize: '24px', lineHeight: '28px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h1>
        {sub && <span style={{ fontSize: '13px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)' }}>{sub}</span>}
      </div>
      {right}
    </div>
  );
}

type Mode = { kind: 'level' } | { kind: 'daily'; day: string } | { kind: 'challenge'; msg: number; from: string; thread: string; moves: number };
type View = { v: 'home'; tab: 'solo' | 'friends' } | { v: 'play'; puzzle: Puzzle; mode: Mode } | { v: 'race' | 'coop'; room: string; level: string; host: boolean } | { v: 'board' };

function startView(s: WrapStart): View {
  if (s.race) return { v: 'race', room: s.race.room, level: s.race.level, host: false };
  if (s.coop) return { v: 'coop', room: s.coop.room, level: s.coop.level, host: false };
  const level = s.level ? levelById(s.level) : null;
  if (level && s.challenge) return { v: 'play', puzzle: level, mode: { kind: 'challenge', ...s.challenge } };
  if (level) return { v: 'play', puzzle: level, mode: { kind: 'level' } };
  return { v: 'home', tab: 'solo' };
}

export function Wrap({ start, onExit }: { start: WrapStart; onExit: () => void }) {
  const [view, setView] = useState<View>(() => startView(start));
  useEffect(() => setView(startView(start)), [start]);
  const [toast, setToast] = useState('');
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const home = (tab: 'solo' | 'friends' = 'solo') => setView({ v: 'home', tab });
  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
        {view.v === 'home' && (
          <Home tab={view.tab} onTab={(tab) => setView({ v: 'home', tab })} onExit={onExit}
            onPlay={(puzzle, mode) => setView({ v: 'play', puzzle, mode })}
            onRace={(room, level, host, coop) => setView({ v: coop ? 'coop' : 'race', room, level, host })}
            onBoard={() => setView({ v: 'board' })} />
        )}
        {view.v === 'play' && (
          <Play key={view.puzzle.id + view.mode.kind} puzzle={view.puzzle} mode={view.mode} say={say}
            onBack={() => home(view.mode.kind === 'level' ? 'solo' : 'friends')}
            onNext={(p) => setView({ v: 'play', puzzle: p, mode: { kind: 'level' } })} />
        )}
        {view.v === 'race' && <RaceScreen key={view.room} room={view.room} level={view.level} host={view.host} say={say} onExit={() => home('friends')} />}
        {view.v === 'board' && <Leaderboard onBack={() => home()} />}
        {view.v === 'coop' && <CoopScreen key={view.room} room={view.room} level={view.level} host={view.host} say={say} onExit={() => home('friends')} />}
      </div>
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </div>
  );
}

// ---------- home: Solo · With friends ----------
type OnRace = (room: string, level: string, host: boolean, coop?: boolean) => void;
function Home({ tab, onTab, onExit, onPlay, onRace, onBoard }: { tab: 'solo' | 'friends'; onTab: (t: 'solo' | 'friends') => void; onExit: () => void; onPlay: (p: Puzzle, m: Mode) => void; onRace: OnRace; onBoard: () => void }) {
  const total = totalStars();
  return (
    <>
      <Header title={gameName()} sub={`${total} of ${ALL_LEVELS.length * 3} stars`} onBack={onExit} backLabel="Back to Games"
        right={
          <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '16px', fontWeight: 700 }}><Star />{total}</span>
            <button type="button" class="px-icon-btn" aria-label="Leaderboard" onClick={onBoard} style={{ width: '44px', height: '44px', background: '#FFE6A1' }}><PixelIcon grid={G.trophy} colours={{ X: INK, Y: '#FFD86A', C: 'var(--cream)' }} px={4} /></button>
          </span>
        } />
      <div role="tablist" aria-label="How to play" style={{ flex: 'none', display: 'flex', gap: '8px', margin: '8px 20px 18px' }}>
        {(['solo', 'friends'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => onTab(t)} style={{ flex: '1 1 0', height: '44px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '17px', fontWeight: 700, color: INK, background: tab === t ? 'var(--pink)' : 'var(--cream)', boxShadow: 'var(--ring-4)', cursor: 'pointer' }}>
            {t === 'solo' ? 'Solo' : 'With friends'}
          </button>
        ))}
      </div>
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '4px 20px 20px' }}>
        {tab === 'solo' ? <Solo onPlay={onPlay} /> : <Friends onPlay={onPlay} onRace={onRace} />}
      </div>
    </>
  );
}

/** The dim behind a sheet, from the very top of the screen (the column starts below the clock). */
const DIM = { top: 'calc(-1 * var(--top-shift, 0px))' };
const card = { background: 'var(--cream)', boxShadow: `${RAISED}`, padding: '14px', boxSizing: 'border-box' } as const;
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;

function Solo({ onPlay }: { onPlay: (p: Puzzle, m: Mode) => void }) {
  const next = ALL_LEVELS.find((l) => isOpen(l) && best(l.id) === undefined);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {WORLDS.map((w) => {
        if (!worldOpen(w)) return (
          <div key={w.n} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: w.colour, boxShadow: R2 }}>
            <PixelIcon {...ICONS.lock} px={3} />
            <b style={{ flex: '1 1 auto', fontSize: '16px', lineHeight: '20px' }}>World {w.n} · {worldName(w)}</b>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-2)' }}>Finish World {w.n - 1}</span>
          </div>
        );
        const done = w.levels.filter((l) => best(l.id) !== undefined).length;
        return (
          <div key={w.n} style={{ ...card, background: `linear-gradient(${w.colour} 0 52px, var(--cream) 52px)` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>World {w.n} · {worldName(w)}</h2>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-2)' }}>{done} / {w.levels.length}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 56px)', justifyContent: 'space-between', rowGap: '16px' }}>
              {w.levels.map((l, i) => isOpen(l) ? (
                <button key={l.id} type="button" aria-label={`Level ${l.id}, ${l.name}, ${stars(l)} stars`} onClick={() => onPlay(l, { kind: 'level' })}
                  style={{ width: '56px', height: '66px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: 0, border: 0, borderRadius: 0, fontFamily: 'inherit', color: INK, background: l === next ? 'var(--pink)' : 'var(--cream)', boxShadow: RAISED, cursor: 'pointer' }}>
                  <b style={{ fontSize: '22px', lineHeight: '24px' }}>{i + 1}</b><Stars n={stars(l)} px={2} gap={1} />
                </button>
              ) : (
                <span key={l.id} role="img" aria-label={`Level ${l.id} is locked`} style={{ width: '56px', height: '66px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--shade-4)', boxShadow: R2 }}>
                  <PixelIcon {...ICONS.lock} px={3} />
                </span>
              ))}
            </div>
            {w.n === 1 && <p style={{ ...note, margin: '14px 0 0' }}>Finish a level to open the next, and finish a world to open the next world. Stars come from how few moves you use.</p>}
          </div>
        );
      })}
    </div>
  );
}

function Friends({ onPlay, onRace }: { onPlay: (p: Puzzle, m: Mode) => void; onRace: OnRace }) {
  const cloud = useCloud(), profile = useProfile();
  const day = today(), daily = useMemo(() => dailyFor(day), [day]);
  const thumb = useMemo(() => load(daily), [daily]);
  const [rows, setRows] = useState<DailyRow[] | null | undefined>(undefined);
  const [chals, setChals] = useState<Challenge[] | undefined>(undefined);
  useEffect(() => {
    if (!cloud.circle) return;
    void dailyBoard(day).then(setRows);
    void myChallenges().then(setChals);
  }, [cloud.circle, day]);
  const mine = best(daily.id);
  const open = useOpenRaces();
  const [picking, setPicking] = useState<'race' | 'coop' | null>(null);
  const [inviting, setInviting] = useState<{ room: string; p: Puzzle; coop: boolean } | null>(null); // the new room, while you pick who to invite
  const host = (p: Puzzle) => { const coop = picking === 'coop'; setPicking(null); setInviting({ room: newRoom(), p, coop }); };
  const ranked = rows?.some((r) => r.member.user_id === cloud.me) ? rows : [...(rows ?? []), ...(profile ? [{ member: { user_id: cloud.me ?? 'me', name: profile.name, look: profile.look, joined_at: '' }, moves: mine ?? 0 }] : [])];
  const { w, h } = boardSize(thumb.board), k = Math.min(104 / w, 108 / h);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div style={card}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ width: '112px', height: '116px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pink-light)', boxShadow: R2, overflow: 'hidden' }}>
            <Board board={thumb.board} state={thumb.state} scale={k} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>{dailyName()}</h2>
            <span style={note}>One new puzzle a day, the same for the whole circle. Fewest moves wins. New one at midnight.</span>
            <button type="button" class="px-btn pink" onClick={() => onPlay(daily, { kind: 'daily', day })} style={{ height: '40px', padding: '0 14px', fontSize: '16px', alignSelf: 'flex-start' }}>{mine ? `Play again · best ${mine}` : 'Play today'}</button>
          </div>
        </div>
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column' }}>
          {!cloud.circle ? <span style={note}>Join your circle to see everyone's moves.</span>
            : rows === undefined ? <Loader label="Loading today's results…" />
            : rows === null ? <span style={note}>The circle's results need a server update (004_wrap.sql). Your best is saved on this phone.</span>
            : ranked!.map((r, i) => {
              const me = r.member.user_id === cloud.me, n = me ? mine : r.moves;
              return (
                <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 8px', background: me ? 'var(--pink-light)' : 'transparent' }}>
                  <b style={{ width: '16px', fontSize: '16px' }}>{n ? i + 1 : '·'}</b>
                  <Face look={r.member.look} size={30} />
                  <span style={{ flex: '1 1 auto', fontSize: '15px', fontWeight: 700 }}>{me ? 'You' : r.member.name}</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{n ? `${n} moves` : 'not yet'}</span>
                </div>
              );
            })}
        </div>
      </div>

      <div style={card}>
        <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>Live race</h2>
        <p style={{ ...note, margin: '6px 0 0' }}>2 to 4 of you, the same puzzle at the same time. First to get every {words().thing} home wins.</p>
        {open.map((r) => {
          const lv = levelById(r.level);
          return (
            <div key={r.room} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '12px', padding: '8px 10px', background: 'var(--pink-light)', boxShadow: R2 }}>
              <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <b style={{ fontSize: '15px', lineHeight: '19px' }}>{r.host}'s race</b>
                <span style={note}>{lv ? `${lv.id} · ${lv.name}` : r.level} · {r.count} of 4</span>
              </div>
              <button type="button" class="px-btn pink" disabled={r.count >= 4} onClick={() => onRace(r.room, r.level, false)} style={{ height: '40px', padding: '0 14px', fontSize: '16px' }}>Join</button>
            </div>
          );
        })}
        <button type="button" class="px-btn" disabled={!cloud.circle} onClick={() => setPicking('race')} style={{ width: '100%', height: '44px', marginTop: '12px', fontSize: '17px', background: '#FFE6A1' }}>Start a race</button>
        {!cloud.circle && <p style={{ ...note, margin: '8px 0 0' }}>Join your circle to race your friends.</p>}
      </div>

      <div style={card}>
        <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>Play together</h2>
        <p style={{ ...note, margin: '6px 0 0' }}>Two of you on one board, each moving your own avatar. You block each other, so plan it together! The Toy room's levels are made for it.</p>
        <button type="button" class="px-btn" disabled={!cloud.circle} onClick={() => setPicking('coop')} style={{ width: '100%', height: '44px', marginTop: '12px', fontSize: '17px', background: '#C7E3F7' }}>Invite a friend to play</button>
      </div>
      {picking && <LevelPicker onClose={() => setPicking(null)} onPick={host} />}
      {inviting && <InvitePicker title={inviting.coop ? 'Who do you play with?' : 'Who do you race?'} text={inviting.coop ? coopText(inviting.room, inviting.p) : inviteText(inviting.room, inviting.p)} onClose={() => setInviting(null)} onSent={() => { onRace(inviting.room, inviting.p.id, true, inviting.coop); setInviting(null); }} />}

      <div style={card}>
        <h2 style={{ margin: 0, fontSize: '18px', lineHeight: '22px' }}>Challenges for you</h2>
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {!cloud.circle ? <span style={note}>Join your circle to get challenges.</span>
            : chals === undefined ? <Loader label="Looking for challenges…" />
            : chals.length === 0 ? <span style={note}>No challenges yet. Finish a level and tap Challenge to send one to a friend.</span>
            : chals.map((c) => (
              <div key={c.msg} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Face look={c.from.look} size={36} />
                <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <b style={{ fontSize: '15px', lineHeight: '19px' }}>{c.from.name}: beat my {c.moves} moves</b>
                  <span style={note}>{c.level.id} · {c.level.name}</span>
                </div>
                <button type="button" class="px-btn pink" onClick={() => onPlay(c.level, { kind: 'challenge', msg: c.msg, from: c.from.name, thread: c.thread, moves: c.moves })} style={{ height: '40px', padding: '0 14px', fontSize: '16px' }}>Play</button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

// ---------- playing ----------
const DIRS: { d: Dir; label: string; rot: number }[] = [{ d: 'u', label: 'Up', rot: 0 }, { d: 'l', label: 'Left', rot: -90 }, { d: 'd', label: 'Down', rot: 180 }, { d: 'r', label: 'Right', rot: 90 }];
export const KEYS: Record<string, Dir> = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' };

/** A big button that repeats while held (arrows), or acts once (Undo/Restart). */
export function PadBtn({ label, onAct, repeat = false, children, w = 60 }: { label: string; onAct: () => void; repeat?: boolean; children: preact.ComponentChildren; w?: number }) {
  const t = useRef(0);
  const stop = () => { clearTimeout(t.current); clearInterval(t.current); };
  useEffect(() => stop, []);
  return (
    <button type="button" class="px-icon-btn" aria-label={label} style={{ width: `${w}px`, height: '52px', touchAction: 'none' }}
      onPointerDown={(e) => { e.preventDefault(); onAct(); if (repeat) t.current = window.setTimeout(() => { t.current = window.setInterval(onAct, 130); }, 300); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (e.detail === 0) onAct(); }}>
      {children}
    </button>
  );
}

/** In a live race the race screen puts its own bar on top, hears about every move and the finish, and keeps the board
 *  still during the countdown. */
export type RaceHooks = { top: preact.ComponentChildren; frozen: boolean; onMove: (wrapped: number, moves: number) => void; onSolved: (moves: number) => void };

export function Play({ puzzle, mode, onBack, onNext, say, race }: { puzzle: Puzzle; mode: Mode; onBack: () => void; onNext: (p: Puzzle) => void; say: (m: string) => void; race?: RaceHooks }) {
  const cloud = useCloud();
  const { board, state: start } = useMemo(() => load(puzzle), [puzzle]);
  const [s, setS] = useState(start);
  const cur = useRef(s); cur.current = s;
  const [done, setDone] = useState<{ moves: number; newBest: boolean } | null>(null);
  const [picking, setPicking] = useState(false);
  const total = start.boxes.length;

  const finish = (moves: number) => {
    if (race) { play('win'); race.onSolved(moves); return; }
    const newBest = record(puzzle.id, moves);
    if (newBest && mode.kind !== 'daily') void submitProgress(totalStars(), levelsDone()); // the circle's leaderboard
    if (mode.kind === 'daily') {
      if (newBest) void submitDaily(mode.day, moves);
      if (getCloud().circle && !wasPosted(mode.day)) { markPosted(mode.day); void sendMessage(`${isBoy() ? '📦' : '🎁'} I ${words().done} today's ${dailyName()} in ${moves} moves! Can you beat it?`, 'group'); }
    }
    if (mode.kind === 'challenge') markChallengeDone(mode.msg);
    setTimeout(() => { play('win'); setDone({ moves, newBest }); }, 280);
  };
  // one step; false if blocked (or the level is over)
  const stepOnce = (d: Dir) => {
    const was = cur.current;
    if (solved(board, was)) return false;
    const n = move(board, was, d);
    if (!n) { play('bump'); return false; }
    cur.current = n; setS(n);
    race?.onMove(wrapped(board, n), n.moves);
    if (wrapped(board, n) > wrapped(board, was)) play('wrap'); else play(n.pushes > was.pushes ? 'push' : 'step');
    if (solved(board, n)) finish(n.moves);
    return true;
  };
  // Tapping makes her walk a whole route; undo takes back a whole tap (or one swipe/arrow step) at a time.
  const auto = useRef(0);
  const actions = useRef<number[]>([]);
  const stopAuto = () => { clearInterval(auto.current); auto.current = 0; };
  useEffect(() => stopAuto, []);
  const step = (d: Dir) => {
    if (done || race?.frozen) return;
    stopAuto();
    actions.current.push(cur.current.moves);
    if (!stepOnce(d)) actions.current.pop();
  };
  const run = (dirs: Dir[]) => {
    stopAuto();
    if (!dirs.length) return;
    actions.current.push(cur.current.moves);
    const left = dirs.slice();
    const go = () => { const d = left.shift(); if (!d || !stepOnce(d)) stopAuto(); };
    go();
    if (left.length) auto.current = window.setInterval(go, 90);
  };
  // Tapping only walks (around gifts, never pushing); every push is yours: tap a gift right next to you, or swipe.
  const tap = (cell: number) => {
    const st = cur.current;
    if (done || race?.frozen || solved(board, st)) return;
    const mx = st.me % board.w, my = Math.floor(st.me / board.w), cx = cell % board.w, cy = Math.floor(cell / board.w);
    if (st.boxes.includes(cell)) {
      const next = Math.abs(cx - mx) + Math.abs(cy - my) === 1;
      if (next) step(cx > mx ? 'r' : cx < mx ? 'l' : cy > my ? 'd' : 'u'); else play('bump');
      return;
    }
    if (!board.inside.has(cell)) return;
    const path = walkPath(board, st.boxes, st.me, cell);
    if (path) run(path); else play('bump');
  };
  const back = () => {
    stopAuto();
    if (done || solved(board, cur.current)) return;
    const to = actions.current.pop() ?? cur.current.moves - 1;
    let u = cur.current;
    while (u.moves > Math.max(0, to)) u = undo(u);
    cur.current = u; setS(u); play('tap');
    race?.onMove(wrapped(board, u), u.moves);
  };
  const restart = () => {
    if (race?.frozen || (race && solved(board, cur.current))) return;
    stopAuto(); actions.current = []; setDone(null); cur.current = start; setS(start); play('tap');
    race?.onMove(0, 0);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key];
      if (d) { e.preventDefault(); step(d); } else if (e.key === 'z' || e.key === 'u' || e.key === 'Backspace') back(); else if (e.key === 'r') restart();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  // fit the board to the space between the numbers and the buttons
  const area = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const size = boardSize(board);
  useEffect(() => {
    const el = area.current!;
    const fit = () => setScale(Math.min(el.clientWidth / size.w, el.clientHeight / size.h, 1.5));
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [size.w, size.h]);
  // swipe: each 36 px of drag is a step, so a long swipe walks several cells; a touch that hardly moves is a tap
  const drag = useRef<{ x: number; y: number; x0: number; y0: number; swiped: boolean } | null>(null);
  const boardEl = useRef<HTMLDivElement>(null);
  const onMove = (e: PointerEvent) => {
    const o = drag.current;
    if (!o) return;
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
    drag.current = { ...o, x: e.clientX, y: e.clientY, swiped: true };
  };
  const onUp = (e: PointerEvent) => {
    const o = drag.current;
    drag.current = null;
    if (!o || o.swiped || Math.hypot(e.clientX - o.x0, e.clientY - o.y0) > 12 || !boardEl.current) return;
    // measured on the drawn board, so it holds however the app is scaled to the screen
    const r = boardEl.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * size.w / CELL), y = Math.floor((((e.clientY - r.top) / r.height) * size.h - PAD) / CELL);
    if (x < 0 || y < 0 || x >= board.w || y >= board.h) return;
    tap(y * board.w + x);
  };
  const [arrows, setArrows] = useState(() => { try { return localStorage.getItem('locket.wrap.arrows') === '1'; } catch { return false; } });
  const toggleArrows = () => { const on = !arrows; setArrows(on); try { localStorage.setItem('locket.wrap.arrows', on ? '1' : '0'); } catch { /* ignore */ } };

  const world = worldOf(puzzle.id);
  const idx = ALL_LEVELS.findIndex((l) => l.id === puzzle.id);
  const after = idx >= 0 ? ALL_LEVELS[idx + 1] : undefined;
  const next = after && isOpen(after) ? after : undefined; // the next level, or the first of the next world once it opens
  const title = mode.kind === 'daily' ? dailyName() : `${puzzle.id} · ${puzzle.name}`;
  const sub = mode.kind === 'daily' ? 'Same puzzle for the whole circle today' : mode.kind === 'challenge' ? `${mode.from}'s challenge` : `World ${world.n} · ${worldName(world)}`;
  const stat = (k: string, v: string) => (
    <div style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 0', background: 'var(--cream)', boxShadow: R2 }}>
      <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{k}</span>
      <b style={{ fontSize: '20px', lineHeight: '24px' }}>{v}</b>
    </div>
  );
  const friends = cloud.members.filter((m) => m.user_id !== cloud.me);
  const challenge = async (thread: string, who: string) => {
    setPicking(false);
    const ok = done && await sendMessage(challengeText(puzzle, done.moves), thread);
    say(ok ? `Challenge sent to ${who}!` : 'Could not send the challenge. Try again in a moment.');
  };

  return (
    <>
      {race ? race.top : (
        <>
        <Header title={title} sub={sub} onBack={onBack} backLabel="Back to the levels"
          right={<button type="button" class="px-icon-btn" aria-label="Arrow buttons" aria-pressed={arrows} onClick={toggleArrows} style={{ width: '44px', height: '44px', background: arrows ? 'var(--pink)' : undefined }}><PixelIcon grid={G.arrow} colours={ink} px={3} /></button>} />
        <div style={{ flex: 'none', display: 'flex', gap: '8px', margin: '4px 20px 0' }}>
          {stat('MOVES', String(s.moves))}
          {mode.kind === 'challenge' ? stat('TO BEAT', String(mode.moves)) : stat('3 STARS AT', String(puzzle.par))}
          {stat(words().Done.toUpperCase(), `${wrapped(board, s)} / ${total}`)}
        </div>
        </>
      )}
      <div ref={area} aria-label={`The puzzle: tap where to walk; tap a ${words().thing} next to you or swipe to push it`} role="application"
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, swiped: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }}
        style={{ flex: '1 1 auto', minHeight: 0, margin: '12px 19px', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none' }}>
        <Board board={board} state={s} scale={scale} world={puzzle.id.startsWith('daily') ? 1 : world.n} rootRef={boardEl} />
      </div>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', margin: '0 20px' }}>
        <div style={{ width: '76px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
          <PadBtn label="Undo" onAct={back}><PixelIcon grid={G.undo} colours={ink} px={3} /></PadBtn>
          <span style={{ fontSize: '13px', fontWeight: 700 }}>Undo</span>
        </div>
        {arrows ? (
          <div style={{ display: 'grid', gridTemplateColumns: '60px 60px 60px', gridTemplateRows: '52px 52px', gap: '10px 8px' }}>
            {DIRS.map(({ d, label, rot }) => (
              <div key={d} style={d === 'u' ? { gridColumn: 2, gridRow: 1 } : { gridRow: 2 }}>
                <PadBtn label={label} repeat onAct={() => step(d)}>
                  <span style={{ display: 'flex', transform: `rotate(${rot}deg)` }}><PixelIcon grid={G.arrow} colours={ink} px={3} /></span>
                </PadBtn>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ ...note, flex: '1 1 auto', margin: 0, alignSelf: 'center', textAlign: 'center' }}>
            Tap where to walk · tap a {thingName(world)} next to you, or swipe, to push it
          </p>
        )}
        <div style={{ width: '76px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
          <PadBtn label="Restart" onAct={restart}><PixelIcon grid={G.restart} colours={ink} px={3} /></PadBtn>
          <span style={{ fontSize: '13px', fontWeight: 700 }}>Restart</span>
        </div>
      </div>

      {done && (
        <>
          <div class="lk-dim" style={DIM} />
          <div class="lk-pop-in" role="dialog" aria-label="Level complete" style={{ position: 'absolute', left: '20px', right: '20px', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', padding: '22px 20px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink)' }}>
            {mode.kind === 'challenge' ? (
              <>
                <PixelIcon grid={G.trophy} colours={{ X: INK, Y: '#FFD86A', C: 'var(--cream)' }} px={6} />
                <h2 style={{ margin: 0, fontSize: '28px', lineHeight: '32px' }}>{done.moves < mode.moves ? 'You beat it!' : done.moves === mode.moves ? "It's a tie!" : 'So close!'}</h2>
                <span style={{ fontSize: '16px', lineHeight: '20px', fontWeight: 700, color: 'var(--ink-2)' }}>You: {done.moves} moves · {mode.from}: {mode.moves}</span>
                <button type="button" class="px-btn pink" onClick={() => { void sendMessage(`🎁 I did your ${puzzle.id} · ${puzzle.name} in ${done.moves} moves!`, mode.thread); say(`Told ${mode.from}!`); onBack(); }} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Tell {mode.from}</button>
                <button type="button" class="px-btn" onClick={restart} style={{ width: '100%', height: '44px', fontSize: '17px' }}>Try again</button>
              </>
            ) : (
              <>
                <h2 style={{ margin: 0, fontSize: '32px', lineHeight: '36px' }}>All wrapped!</h2>
                <Stars n={starsFor(done.moves, puzzle.par)} px={7} gap={10} />
                <span style={{ fontSize: '16px', lineHeight: '20px', fontWeight: 700, color: 'var(--ink-2)', textAlign: 'center' }}>
                  {done.moves} moves · 3 stars at {puzzle.par}{done.newBest ? ' · new best' : ''}
                </span>
                {mode.kind === 'level' && next && <button type="button" class="px-btn pink" onClick={() => onNext(next)} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Next level</button>}
                {(mode.kind === 'daily' || !next) && <button type="button" class="px-btn pink" onClick={onBack} style={{ width: '100%', height: '52px', fontSize: '20px' }}>{mode.kind === 'daily' ? 'See the circle' : 'Back to the levels'}</button>}
                <div style={{ width: '100%', display: 'flex', gap: '12px' }}>
                  <button type="button" class="px-btn" onClick={restart} style={{ flex: '1 1 0', height: '44px', fontSize: '17px' }}>Replay</button>
                  {mode.kind === 'level' && (
                    <button type="button" class="px-btn" disabled={!cloud.circle} onClick={() => setPicking(true)} style={{ flex: '1 1 0', height: '44px', fontSize: '17px', background: '#FFE6A1' }}>
                      <PixelIcon {...ICONS.gift} px={3} /><span>Challenge</span>
                    </button>
                  )}
                </div>
                {mode.kind === 'level' && <span style={{ ...note, textAlign: 'center' }}>Challenge sends this level to a friend in Chat: "Beat my {done.moves} moves"</span>}
              </>
            )}
          </div>
        </>
      )}

      {picking && (
        <>
          <div class="lk-dim" style={DIM} onClick={() => setPicking(false)} />
          <div class="lk-sheet lk-pop-in" role="dialog" aria-label="Challenge a friend">
            <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>Who do you challenge?</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }}>
              <button type="button" class="px-btn" onClick={() => challenge('group', 'the circle')} style={{ height: '52px', justifyContent: 'flex-start', padding: '0 12px', fontSize: '17px' }}>Everyone (group chat)</button>
              {cloud.privateChats && friends.map((m) => (
                <button key={m.user_id} type="button" class="px-btn" onClick={() => challenge(m.user_id, m.name)} style={{ height: '52px', justifyContent: 'flex-start', gap: '12px', padding: '0 12px', fontSize: '17px' }}>
                  <Face look={m.look} size={32} /><span>{m.name}</span>
                </button>
              ))}
              <button type="button" class="px-btn" onClick={() => setPicking(false)} style={{ height: '44px', fontSize: '16px' }}>Cancel</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
