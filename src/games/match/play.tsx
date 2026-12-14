// Pastel Match, playing: a level's goal (or the Daily/Free star meter), score and moves left at the top, the board in
// the middle (swipe a sweet, or tap one then a neighbour). A swap that makes no row of three slides back with a little nudge. Matches pop with sparkles,
// sweets fall, new ones drop in and cascades chain ("Sweet! ×2"). After the last move: the score, stars and Play again.
import { useEffect, useRef, useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { PixelIcon } from '../../ui/icons';
import { Header, Stars } from '../../ui/wrap/Wrap';
import { myBest, submitScore } from '../scores';
import { Boulder, Sparkle, Sweet, sweets } from './art';
import { isBoy } from '../../ui/theme';
import {
  adjacent, at, CHERRY, clearRuns, type Clear, findMove, type Grid, H, MOVES, newBoard, points, rainbowSwap, rng, settle, shuffle,
  STAR_AT, starsFor, swapWorks, W, xy,
} from './engine';
import { cherriesWanted, count, goalMet, goalText, type LevelDef, levelById, LEVELS, levelStars, progressOf , levelName } from './levels';
import { loadSave, recordClear } from './progress';

export type Mode = { kind: 'daily'; day: string } | { kind: 'play' } | { kind: 'level'; id: string };
export const periodOf = (m: Mode) => (m.kind === 'daily' ? m.day : m.kind === 'level' ? m.id : 'all');
const SWEET_NAMES = () => sweets().map((a) => a.name);

const C = 48, PAD = 8; // a cell is a 12-px sweet at 4×
const BW = W * C + PAD * 2, BH = H * C + PAD * 2;
const R2 = 'var(--ring-2)';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const COMBO_GIRL = ['', '', 'Sweet!', 'Yummy!', 'Divine!', 'Sugar rush!'], COMBO_BOY = ['', '', 'Blast!', 'Boom!', 'Mega!', 'Overdrive!'];
const COMBO = () => (isBoy() ? COMBO_BOY : COMBO_GIRL);
const DIM = { top: 'calc(-1 * var(--top-shift, 0px))' };
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;

/** How a sweet arrives at its cell: sliding in from (dx, dy) cells away, or nudging towards it and back (a swap that
 *  didn't work). `n` restarts the animation. */
type Anim = { dx: number; dy: number; ms: number; nudge?: boolean; n: number };
type Fx =
  | { t: 'pop'; key: number; i: number; k: number; sp: string }
  | { t: 'plus'; key: number; x: number; y: number; text: string }
  | { t: 'row'; key: number; y: number }
  | { t: 'rainbow'; key: number };

const CSS = `
@keyframes pm-from { from { transform: translate(var(--dx), var(--dy)); } to { transform: none; } }
@keyframes pm-nudge { 0%, 100% { transform: none; } 45%, 55% { transform: translate(var(--dx), var(--dy)); } }
@keyframes pm-pop { 0% { transform: scale(1); opacity: 1; } 35% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(0.2); opacity: 0; } }
@keyframes pm-spark { 0% { opacity: 0; transform: none; } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--sx), var(--sy)); } }
@keyframes pm-plus { 0% { opacity: 0; transform: translateY(8px); } 20% { opacity: 1; transform: none; } 75% { opacity: 1; } 100% { opacity: 0; transform: translateY(-24px); } }
@keyframes pm-combo { 0% { opacity: 0; transform: scale(0.5); } 18% { opacity: 1; transform: scale(1.15); } 30% { transform: scale(1); } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-16px); } }
@keyframes pm-bob { 0%, 100% { transform: none; } 50% { transform: translateY(-4px); } }
@keyframes pm-hint { 0%, 100% { transform: none; } 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
@keyframes pm-row { 0% { opacity: 0.95; transform: scaleX(0.15); } 40% { opacity: 0.9; transform: scaleX(1); } 100% { opacity: 0; transform: scaleX(1); } }
@keyframes pm-flash { 0% { opacity: 0.85; } 100% { opacity: 0; } }
.pm-pop { animation: pm-pop 0.28s steps(5) both; }
.pm-spark { position: absolute; animation: pm-spark 0.42s steps(6) both; }
.pm-plus { position: absolute; animation: pm-plus 0.9s steps(9) both; pointer-events: none; }
.pm-combo { animation: pm-combo 1.1s steps(11) both; }
.pm-bob { animation: pm-bob 0.6s steps(1, end) infinite; }
.pm-hint { animation: pm-hint 0.5s steps(2, end) 3; }
.pm-row { animation: pm-row 0.36s steps(6) both; }
.pm-flash { animation: pm-flash 0.5s steps(5) both; }
@media (prefers-reduced-motion: reduce) { .pm-bob, .pm-hint, .pm-combo, .pm-plus, .pm-spark, .pm-row, .pm-flash { animation: none !important; } .pm-spark, .pm-row, .pm-flash { display: none; } }
`;
export const MatchStyles = () => <style>{CSS}</style>;

export function Play({ mode, onBack, onBoard, onNext }: { mode: Mode; onBack: () => void; onBoard: () => void; onNext?: (id: string) => void }) {
  const period = periodOf(mode);
  const level: LevelDef | null = mode.kind === 'level' ? levelById(mode.id) : null;
  const moves = level ? level.moves : MOVES;
  const seed = mode.kind === 'daily' ? `pastel-match|${mode.day}` : `free|${Date.now()}|${Math.random()}`; // levels get a fresh board every try
  const [round, setRound] = useState(0); // Play again starts a new round (the same board again for the Daily)
  const r = useRef(rng(seed));
  const [grid, setGrid] = useState<Grid>(() => newBoard(r.current));
  const g = useRef(grid); g.current = grid;
  const [anims, setAnims] = useState<Record<number, Anim>>({});
  const [fx, setFx] = useState<Fx[]>([]);
  const [combo, setCombo] = useState<{ key: number; text: string } | null>(null);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(moves);
  // a level's goal: what's been collected, made and chained, the jelly still there, cherries dropped
  const goal = useRef({ collected: [] as number[], specials: 0, combos: 0, jelly: new Set<number>(level?.jelly ?? []), dropped: 0 });
  const [prog, setProg] = useState(() => (level ? progressOf(level.goal, { score: 0, ...goal.current, jellyLeft: goal.current.jelly.size }) : null));
  const [jelly, setJelly] = useState<Set<number>>(() => new Set(level?.jelly ?? []));
  const [sel, setSel] = useState<number | null>(null);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [done, setDone] = useState<{ score: number; newBest: boolean; won?: boolean; stars?: number } | null>(null);
  const [toast, setToast] = useState('');
  const busy = useRef(false), alive = useRef(true), n = useRef(1), totals = useRef({ score: 0, left: moves });
  const best = myBest('match', period);
  useEffect(() => () => { alive.current = false; }, []);

  const restart = () => {
    r.current = rng(mode.kind === 'daily' ? seed : `free|${Date.now()}|${Math.random()}`);
    const b = newBoard(r.current);
    totals.current = { score: 0, left: moves };
    goal.current = { collected: [], specials: 0, combos: 0, jelly: new Set(level?.jelly ?? []), dropped: 0 };
    setJelly(new Set(level?.jelly ?? []));
    if (level) setProg(progressOf(level.goal, { score: 0, ...goal.current, jellyLeft: goal.current.jelly.size }));
    setGrid(b); setAnims({}); setFx([]); setCombo(null); setScore(0); setLeft(moves); setSel(null); setHint(null); setDone(null);
    busy.current = false; setRound((x) => x + 1); play('tap');
  };

  // a hint wiggles a working swap after a while without one
  useEffect(() => {
    setHint(null);
    if (done) return;
    const t = setTimeout(() => { if (!busy.current) setHint(findMove(g.current)); }, 7000);
    return () => clearTimeout(t);
  }, [grid, sel, done]);

  const rm = reduced();
  const T = { swap: rm ? 60 : 150, pop: rm ? 120 : 280, cell: rm ? 0 : 55, fall: rm ? 60 : 110 };

  /** Shows one round of clearing (pops, blasts, points), then lets everything fall. */
  const showClear = async (res: { grid: Grid; clear: Clear }, chain: number) => {
    const c = res.clear, pts = points(c, chain);
    totals.current.score += pts; setScore(totals.current.score);
    if (level) { count(c, chain, goal.current); setJelly(new Set(goal.current.jelly)); }
    const k = n.current;
    const cx = c.gone.reduce((s, q) => s + xy(q.i)[0], 0) / c.gone.length, cy = c.gone.reduce((s, q) => s + xy(q.i)[1], 0) / c.gone.length;
    setFx([
      ...c.gone.map((q, j) => ({ t: 'pop' as const, key: k * 1000 + j, i: q.i, k: q.p.k, sp: q.p.sp })),
      ...c.blasts.map((b, j) => (b.sp === 'rainbow' ? { t: 'rainbow' as const, key: k * 1000 + 500 + j } : { t: 'row' as const, key: k * 1000 + 500 + j, y: xy(b.i)[1] })),
      { t: 'plus', key: k * 1000 + 900, x: PAD + cx * C + C / 2, y: PAD + cy * C, text: `+${pts}` },
    ]);
    n.current++;
    if (chain >= 2) { setCombo({ key: k, text: `${COMBO()[Math.min(chain, 5)]} ×${chain}` }); play('coins'); } else play('harvest');
    if (c.made.some((m) => m.p.sp === 'rainbow')) play('unlock'); else if (c.made.length) play('gift');
    if (c.blasts.length) play('wrap');
    setGrid(res.grid);
    await wait(T.pop);
    if (!alive.current) return;
    const s = settle(res.grid, r.current, level ? cherriesWanted(level.goal, res.grid, goal.current.dropped) : 0);
    if (level) { goal.current.dropped += s.dropped; setProg(progressOf(level.goal, { score: totals.current.score, ...goal.current, jellyLeft: goal.current.jelly.size })); }
    const a: Record<number, Anim> = {};
    let far = 0;
    s.fell.forEach((d, id) => { a[id] = { dx: 0, dy: -d, ms: T.fall + d * T.cell, n: n.current }; far = Math.max(far, d); });
    n.current++;
    setAnims(a); setGrid(s.grid);
    play('step');
    await wait(T.fall + far * T.cell + 30);
  };

  const swap = async (a: number, b: number) => {
    if (busy.current || done || totals.current.left <= 0 || !adjacent(a, b)) return;
    const start = g.current;
    setSel(null); setHint(null);
    const [ax, ay] = xy(a), [bx, by] = xy(b);
    busy.current = true;
    if (!swapWorks(start, a, b)) {
      // no row of three: both sweets lean towards each other and back
      play('bump');
      setAnims({ [start[a]!.id]: { dx: bx - ax, dy: by - ay, ms: 300, nudge: true, n: n.current }, [start[b]!.id]: { dx: ax - bx, dy: ay - by, ms: 300, nudge: true, n: n.current } });
      n.current++;
      await wait(300);
      busy.current = false;
      return;
    }
    totals.current.left--; setLeft(totals.current.left);
    play('push');
    const sw = start.slice(); [sw[a], sw[b]] = [sw[b], sw[a]];
    setAnims({ [sw[a]!.id]: { dx: bx - ax, dy: by - ay, ms: T.swap, n: n.current }, [sw[b]!.id]: { dx: ax - bx, dy: ay - by, ms: T.swap, n: n.current } });
    n.current++;
    setGrid(sw);
    await wait(T.swap);
    let chain = 1, cur = sw;
    if (start[a]!.sp === 'rainbow' || start[b]!.sp === 'rainbow') {
      const res = rainbowSwap(start, a, b);
      await showClear(res, chain++);
      cur = g.current;
    }
    for (let moved = [a, b]; alive.current; moved = []) {
      const res = clearRuns(cur, moved);
      if (!res) break;
      await showClear(res, chain++);
      cur = g.current;
    }
    if (!alive.current) return;
    setTimeout(() => setFx([]), 500);
    const sc = totals.current.score;
    const won = level && goalMet(progressOf(level.goal, { score: sc, ...goal.current, jellyLeft: goal.current.jelly.size }));
    if (won) {
      const stars = levelStars(level.moves, totals.current.left);
      const { newStars } = recordClear(loadSave(), level.id, stars);
      await wait(500);
      if (!alive.current) return;
      play('win');
      setDone({ score: sc, newBest: newStars, won: true, stars });
    } else if (totals.current.left <= 0) {
      const newBest = level ? false : submitScore('match', period, sc);
      await wait(500);
      if (!alive.current) return;
      play(level ? 'bump' : 'win');
      setDone({ score: sc, newBest, won: false });
    } else if (!findMove(cur)) {
      // stuck: mix the sweets up (each slides from where it was)
      setToast('No swaps left: shuffling!');
      setTimeout(() => setToast(''), 1800);
      play('shoo');
      await wait(400);
      const mixed = shuffle(cur, r.current);
      const was = new Map(cur.map((p, i) => [p!.id, i]));
      const an: Record<number, Anim> = {};
      mixed.forEach((p, i) => { const o = was.get(p!.id) ?? i, [ox, oy] = xy(o), [x, y] = xy(i); an[p!.id] = { dx: ox - x, dy: oy - y, ms: rm ? 0 : 360, n: n.current }; });
      n.current++;
      setAnims(an); setGrid(mixed);
      await wait(rm ? 60 : 380);
    }
    busy.current = false;
  };

  // touch: swipe a sweet towards a neighbour, or tap one and then a neighbour
  const boardEl = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);
  const cellAt = (e: PointerEvent) => {
    const rect = boardEl.current!.getBoundingClientRect(), k = rect.width / BW;
    const x = Math.floor((e.clientX - rect.left - PAD * k) / (C * k)), y = Math.floor((e.clientY - rect.top - PAD * k) / (C * k));
    return x < 0 || y < 0 || x >= W || y >= H ? -1 : at(x, y);
  };
  const onDown = (e: PointerEvent) => {
    if (busy.current || done) return;
    const i = cellAt(e);
    if (i < 0) return;
    drag.current = { i, x: e.clientX, y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.moved) return;
    const k = boardEl.current!.getBoundingClientRect().width / BW;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < C * k * 0.35) return;
    d.moved = true;
    const [x, y] = xy(d.i);
    const [tx, ty] = Math.abs(dx) > Math.abs(dy) ? [x + Math.sign(dx), y] : [x, y + Math.sign(dy)];
    if (tx >= 0 && ty >= 0 && tx < W && ty < H) void swap(d.i, at(tx, ty));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    if (sel === null || sel === d.i) { setSel(sel === d.i ? null : d.i); play('tap'); return; }
    if (adjacent(sel, d.i)) void swap(sel, d.i);
    else { setSel(d.i); play('tap'); }
  };

  // fit the board between the numbers and the tip at the bottom
  const area = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = area.current!;
    const fit = () => setScale(Math.max(0.5, Math.min((el.clientWidth - 32) / BW, (el.clientHeight - 70) / BH, 1.3))); // room for the tip below
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stars = starsFor(score);
  const stat = (k: string, v: string, hot = false) => (
    <div style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 0', background: hot ? 'var(--pink-light)' : 'var(--cream)', boxShadow: R2 }}>
      <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{k}</span>
      <b style={{ fontSize: '20px', lineHeight: '24px' }}>{v}</b>
    </div>
  );
  const fill = Math.min(1, score / STAR_AT[2]);

  return (
    <>
      <Header title={level ? `${level.id} · ${levelName(level)}` : mode.kind === 'daily' ? (isBoy() ? 'Daily gems' : 'Daily sweets') : 'Free play'} sub={level ? goalText(level.goal, SWEET_NAMES()) : mode.kind === 'daily' ? 'The same board for the whole circle today' : 'A new board every game'} onBack={onBack} backLabel="Back to Pastel Match" />
      <div style={{ flex: 'none', display: 'flex', gap: '8px', margin: '4px 20px 0' }}>
        {level && prog ? stat('GOAL', `${prog.done} / ${prog.need}`, goalMet(prog)) : stat('SCORE', String(score))}
        {stat('MOVES LEFT', String(left), left <= 5)}
        {level ? stat('SCORE', String(score)) : stat('BEST', best === undefined ? '–' : String(best))}
      </div>
      {level && prog && (
        /* the goal meter: fills as the goal comes together */
        <div role="img" aria-label={`${prog.done} of ${prog.need}`} style={{ flex: 'none', position: 'relative', height: '14px', margin: '14px 28px 4px', background: 'var(--cream-2)', boxShadow: R2 }}>
          <i style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(1, prog.done / prog.need) * 100}%`, background: 'repeating-linear-gradient(90deg, #9FDDB8 0 12px, #7CCB9C 12px 16px)', transition: rm ? 'none' : 'width 0.3s steps(4)' }} />
        </div>
      )}
      {!level && <div role="img" aria-label={`${stars} of 3 stars so far`} style={{ flex: 'none', position: 'relative', height: '14px', margin: '14px 28px 4px', background: 'var(--cream-2)', boxShadow: R2 }}>
        <i style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: 'repeating-linear-gradient(90deg, var(--pink) 0 12px, var(--pink-mid) 12px 16px)', transition: rm ? 'none' : 'width 0.3s steps(4)' }} />
        {STAR_AT.map((s, i) => (
          <span key={s} style={{ position: 'absolute', left: `calc(${(s / STAR_AT[2]) * 100}% - 12px)`, top: '-6px' }}>
            <PixelIcon grid={['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.']} colours={{ 1: score >= s ? '#F2C46B' : 'var(--shade-3)', 2: score >= s ? '#FFFFFF' : 'var(--shade-3)' }} px={i === 2 ? 4 : 3} />
          </span>
        ))}
      </div>}

      {/* the board and the tip under it, centred together in the space left */}
      <div ref={area} style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ flex: 'none', margin: '12px 16px 8px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: `${BW * scale}px`, height: `${BH * scale}px`, flex: 'none' }}>
          <div ref={boardEl} role="application" aria-label={`The board: swipe a ${isBoy() ? 'gem' : 'sweet'} towards a neighbour, or tap two side by side, to swap them`}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }}
            style={{ position: 'relative', width: `${BW}px`, height: `${BH}px`, transform: `scale(${scale})`, transformOrigin: '0 0', touchAction: 'none', userSelect: 'none', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink)' }}>
            {/* checked tiles; the board clips sweets dropping in from above */}
            <div style={{ position: 'absolute', left: `${PAD}px`, top: `${PAD}px`, width: `${W * C}px`, height: `${H * C}px`, overflow: 'hidden', background: `repeating-conic-gradient(#FDE7EF 0 25%, #FFF7FA 0 50%) 0 0 / ${C * 2}px ${C * 2}px` }}>
              {[...jelly].map((i) => <span key={`j${i}`} aria-hidden="true" style={{ position: 'absolute', left: `${xy(i)[0] * C}px`, top: `${xy(i)[1] * C}px`, width: `${C}px`, height: `${C}px`, background: 'rgba(244, 154, 184, 0.45)', boxShadow: 'inset 0 0 0 3px rgba(224, 122, 156, 0.6)' }} />)}
              {sel !== null && <span style={{ position: 'absolute', left: `${xy(sel)[0] * C}px`, top: `${xy(sel)[1] * C}px`, width: `${C}px`, height: `${C}px`, background: '#FFFFFF', boxShadow: 'inset 0 0 0 4px var(--pink-dark)' }} />}
              {grid.map((p, i) => {
                if (!p) return null;
                const [x, y] = xy(i), a = anims[p.id];
                const move = a && !rm && a.ms > 0
                  ? { '--dx': `${a.dx * C}px`, '--dy': `${a.dy * C}px`, animation: a.nudge ? `pm-nudge ${a.ms}ms steps(6) both` : `pm-from ${a.ms}ms ${a.dy < 0 && !a.dx ? 'cubic-bezier(0.5, 0, 1, 1)' : 'steps(4)'} both` }
                  : undefined;
                const wiggle = sel === i ? 'pm-bob' : hint && hint.includes(i) ? 'pm-hint' : undefined;
                return (
                  <div key={p.id} data-cell={i} data-k={p.k} data-sp={p.sp} style={{ position: 'absolute', left: `${x * C}px`, top: `${y * C}px`, width: `${C}px`, height: `${C}px` }}>
                    <div key={`${p.id}:${a?.n ?? 0}`} style={move}>
                      <div class={wiggle}>{p.k === CHERRY ? (isBoy() ? <Boulder size={C} /> : <Cherry size={C} />) : <Sweet k={p.k} sp={p.sp} size={C} />}</div>
                    </div>
                  </div>
                );
              })}
              {fx.map((f) => {
                if (f.t === 'pop') {
                  const [x, y] = xy(f.i);
                  return (
                    <div key={f.key} style={{ position: 'absolute', left: `${x * C}px`, top: `${y * C}px`, width: `${C}px`, height: `${C}px`, pointerEvents: 'none' }}>
                      <div class="pm-pop"><Sweet k={f.k} sp={f.sp === 'stripe' || f.sp === 'rainbow' ? f.sp : 'none'} size={C} /></div>
                      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], j) => (
                        <span key={j} class="pm-spark" style={{ left: `${C / 2 - 6}px`, top: `${C / 2 - 6}px`, '--sx': `${sx * 26}px`, '--sy': `${sy * 26}px` }}><Sparkle size={12} colour={j % 2 ? '#FFFFFF' : '#FFE27A'} /></span>
                      ))}
                    </div>
                  );
                }
                if (f.t === 'row') return <span key={f.key} class="pm-row" style={{ position: 'absolute', left: 0, top: `${f.y * C + 12}px`, width: `${W * C}px`, height: `${C - 24}px`, background: '#FFFFFF', boxShadow: '0 -4px 0 0 #FFE27A, 0 4px 0 0 #FFE27A', pointerEvents: 'none' }} />;
                if (f.t === 'rainbow') return <span key={f.key} class="pm-flash" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(var(--pink-mid), #FFD86A, #9FDDB8, #8FC8EE, #C9A3EC)', pointerEvents: 'none' }} />;
                return null;
              })}
            </div>
            {fx.map((f) => f.t === 'plus' && (
              <b key={f.key} class="pm-plus" style={{ left: `${f.x - 40}px`, top: `${f.y}px`, width: '80px', textAlign: 'center', fontSize: '22px', lineHeight: '26px', color: 'var(--ink)', textShadow: '2px 0 0 #FFF, -2px 0 0 #FFF, 0 2px 0 #FFF, 0 -2px 0 #FFF, 2px 2px 0 #FFF, -2px -2px 0 #FFF, 2px -2px 0 #FFF, -2px 2px 0 #FFF' }}>{f.text}</b>
            ))}
            {combo && (
              <div key={combo.key} style={{ position: 'absolute', left: 0, right: 0, top: '38%', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
                <span class="pm-combo on-scene-title" style={{ fontSize: '40px', lineHeight: '44px', fontWeight: 700, whiteSpace: 'nowrap' }}>{combo.text}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <p style={{ ...note, flex: 'none', margin: '8px 20px 0', textAlign: 'center' }}>
        {isBoy() ? 'Swipe a gem, or tap two side by side · 4 in a row makes a striped gem, 5 a prism' : 'Swipe a sweet, or tap two side by side · 4 in a row makes a striped sweet, 5 a rainbow'}
      </p>
      </div>

      {done && (
        <>
          <div class="lk-dim" style={DIM} />
          <div key={round} class="lk-pop-in" role="dialog" aria-label={done.won ? 'Level clear' : 'Out of moves'} style={{ position: 'absolute', left: '20px', right: '20px', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', padding: '22px 20px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink)' }}>
            {level ? (
              <>
                <h2 style={{ margin: 0, fontSize: '32px', lineHeight: '36px' }}>{done.won ? 'Level clear!' : 'Out of moves'}</h2>
                {done.won ? <Stars n={done.stars ?? 1} px={7} gap={10} /> : <span style={{ ...note, textAlign: 'center' }}>{goalText(level.goal, SWEET_NAMES())}: {prog?.done} of {prog?.need}. Have another go!</span>}
                {done.won && <span style={{ fontSize: '15px', lineHeight: '20px', fontWeight: 700, color: done.newBest ? 'var(--pink-dark)' : 'var(--ink-2)', textAlign: 'center' }}>{done.newBest ? 'New stars!' : `${totals.current.left} moves to spare · ${done.score} points`}</span>}
                {done.won && (() => { const i = LEVELS.findIndex((l) => l.id === level.id), nx = LEVELS[i + 1]; return nx && onNext ? <button type="button" class="px-btn pink" onClick={() => onNext(nx.id)} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Next level</button> : <button type="button" class="px-btn pink" onClick={onBack} style={{ width: '100%', height: '52px', fontSize: '20px' }}>All levels done!</button>; })()}
                <div style={{ width: '100%', display: 'flex', gap: '12px' }}>
                  <button type="button" class={done.won ? 'px-btn' : 'px-btn pink'} onClick={restart} style={{ flex: '1 1 0', height: done.won ? 44 : 52, fontSize: done.won ? '17px' : '20px' }}>{done.won ? 'Replay' : 'Try again'}</button>
                  <button type="button" class="px-btn" onClick={onBack} style={{ flex: '1 1 0', height: done.won ? 44 : 52, fontSize: '17px' }}>Levels</button>
                </div>
              </>
            ) : (
              <>
                <span style={{ fontSize: '16px', lineHeight: '20px', fontWeight: 700, color: 'var(--ink-2)' }}>Out of moves!</span>
                <h2 style={{ margin: 0, fontSize: '44px', lineHeight: '48px' }}>{done.score}</h2>
                <Stars n={starsFor(done.score)} px={7} gap={10} />
                <span style={{ fontSize: '15px', lineHeight: '20px', fontWeight: 700, color: done.newBest ? 'var(--pink-dark)' : 'var(--ink-2)', textAlign: 'center' }}>
                  {done.newBest ? (mode.kind === 'daily' ? 'New best today!' : 'New best!') : `Your best: ${myBest('match', period) ?? done.score}`}
                </span>
                <span style={{ ...note, textAlign: 'center' }}>Stars at {STAR_AT.join(' · ')}</span>
                <button type="button" class="px-btn pink" onClick={restart} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Play again</button>
                <div style={{ width: '100%', display: 'flex', gap: '12px' }}>
                  <button type="button" class="px-btn" onClick={onBoard} style={{ flex: '1 1 0', height: '44px', fontSize: '17px', background: '#FFE6A1' }}>Leaderboard</button>
                  <button type="button" class="px-btn" onClick={onBack} style={{ flex: '1 1 0', height: '44px', fontSize: '17px' }}>Menu</button>
                </div>
              </>
            )}
          </div>
        </>
      )}
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </>
  );
}

/** A cherry (drop levels): two cherries on a stalk, drawn on the same grid as the sweets. */
function Cherry({ size }: { size: number }) {
  const grid = ['......X.....', '.....XGX....', '....XG.GX...', '...XG..GXX..', '..XG..X..X..', '.XXX.XRRX...', 'XRRRXRRRRX..', 'XRLRRXRRRRX.', 'XRRRRXRLRRX.', '.XRRXXRRRX..', '..XX..XXX...', '............'];
  return <PixelIcon grid={grid} colours={{ X: '#3A2230', G: '#6DBE6A', R: '#E0495E', L: '#FF9AA8' }} px={size / 12} />;
}
