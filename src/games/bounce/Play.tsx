// Playing a Bounce level (decision 105): the original game ticks 25 times a second (40 ms); we draw at the screen's
// rate, easing the ball and critters between ticks. Touch: the left half steers (◀ / ▶ by where your thumb is), the
// right half jumps (hold to keep bouncing, as on the phone); arrows / A-D + Space / W / Up on a keyboard.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { COLOURS, DEFAULT_LOOK } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { useProfile } from '../../state/profile';
import { loadArt, skyOf, type World } from '../dash/assets';
import type { Layout } from '../dash/Game';
import { Btn, BUTTER, Chip, CREAM, ICON, INK, PINK, PINK_D, Px, raised } from '../dash/ui';
import { mix } from './art';
import LEVELS from './levels.json';
import { cleared as isCleared, recordClear, type Save } from './progress';
import { draw, follow, prerender, type Scene, type Tween } from './render';
import { createState, type GameState, type LevelDefinition, type Mode, step, TICK_MS } from './sim';

export const NAMES = ['First Bounce', 'Rings and Thorns', 'Big Ball', 'Water Works', 'Up and Up', 'Narrow Ways', 'Spiker Den', 'Deep Down', 'Long Road', 'High Hoops', 'The Last Ring'];
export const WORLD_OF: World[] = ['candy', 'berry', 'tea', 'moon', 'sky', 'jungle', 'cove', 'forest', 'candy', 'berry', 'tea'];
export const levelDef = (n: number) => LEVELS[n - 1] as unknown as LevelDefinition;
type Phase = 'play' | 'paused' | 'clear' | 'over';
type Zone = 'l' | 'r' | 'j';
type Hud = { lives: number; rings: number; total: number; score: number; boost: number };

/** Your ball's colour: your outfit's, made a touch deeper if it's very pale. */
export function ballColour(outfit: number) {
  const hex = COLOURS.outfit[outfit]?.hex ?? '#F7B9CB';
  const p = (i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const lum = (p(0) * 0.3 + p(1) * 0.59 + p(2) * 0.11) / 255;
  return lum > 0.86 ? mix(hex, '#5A3A57', 0.2) : hex; // deeper in its own hue (no pink tint: the game is for everyone)
}

export function Play({ L, n, save, onSave, onPlay, onMenu }: { L: Layout; n: number; save: Save; onSave: (s: Save) => void; onPlay: (n: number) => void; onMenu: () => void }) {
  const def = levelDef(n), world = WORLD_OF[n - 1];
  const profile = useProfile();
  const colour = useMemo(() => ballColour((profile?.look ?? DEFAULT_LOOK).outfit.color), [profile?.look]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<GameState>(createState(def));
  const scene = useRef<Scene | null>(null);
  const Lr = useRef(L); Lr.current = L;
  const saveRef = useRef(save); saveRef.current = save;
  const phaseRef = useRef<Phase>('play');
  const [phase, setPhaseState] = useState<Phase>('play');
  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };
  const [hud, setHud] = useState<Hud>({ lives: 3, rings: 0, total: def.totalRings, score: 0, boost: 0 });
  const [result, setResult] = useState<{ score: number; best: boolean } | null>(null);
  const keys = useRef({ left: false, right: false, jump: false });
  const touches = useRef(new Map<number, Zone>());
  const [held, setHeld] = useState({ l: false, r: false, j: false });
  useEffect(() => { if (scene.current) scene.current.colour = colour; }, [colour]);

  useEffect(() => {
    let raf = 0, alive = true, last = performance.now(), acc = 0, lastHud = '';
    const s = state.current, cam = { x: 0, y: 0 };
    let prev = { bx: s.ball.x, by: s.ball.y, hz: s.hazards.map((h) => ({ x: h.min.x * 12 + h.offset.x, y: h.min.y * 12 + h.offset.y })) };
    let snapped = false;
    loadArt(world).then((art) => { if (alive) scene.current = { art, world, still: prerender(s.tiles, art), colour }; }).catch(() => { /* offline: the sky colour shows */ });
    const input = () => {
      const k = keys.current;
      let left = k.left, right = k.right, jump = k.jump;
      touches.current.forEach((z) => { if (z === 'l') left = true; else if (z === 'r') right = true; else jump = true; });
      return { left, right, jump };
    };
    const tick = (now: number) => {
      const dt = Math.min(240, now - last); last = now;
      const st = state.current;
      if (phaseRef.current === 'play' && scene.current) {
        acc += dt;
        while (acc >= TICK_MS && st.mode === 'playing') {
          acc -= TICK_MS;
          prev = { bx: st.ball.x, by: st.ball.y, hz: st.hazards.map((h) => ({ x: h.min.x * 12 + h.offset.x, y: h.min.y * 12 + h.offset.y })) };
          const was = { x: st.ball.x, y: st.ball.y };
          for (const cue of step(st, input())) play(cue === 'up' ? 'coins' : cue === 'pop' ? 'bump' : cue === 'boing' ? 'step' : 'unlock');
          // a respawn or a size change jumps the ball: don't ease across it
          if (Math.abs(st.ball.x - was.x) > 30 || Math.abs(st.ball.y - was.y) > 30) prev = { ...prev, bx: st.ball.x, by: st.ball.y };
          const mode = st.mode as Mode;
          if (mode === 'complete' || mode === 'won') { const r = recordClear(saveRef.current, n, st.score); onSave(r.save); setResult({ score: st.score, best: r.best }); play('win'); setTimeout(() => alive && setPhase('clear'), 700); }
          else if (mode === 'gameover') setTimeout(() => alive && setPhase('over'), 500);
        }
        if (acc > TICK_MS) acc = 0;
      }
      const a = phaseRef.current === 'play' ? Math.min(1, acc / TICK_MS) : 1;
      const tw: Tween = {
        bx: prev.bx + (st.ball.x - prev.bx) * a, by: prev.by + (st.ball.y - prev.by) * a,
        hz: st.hazards.map((h, i) => { const p = prev.hz[i], x = h.min.x * 12 + h.offset.x, y = h.min.y * 12 + h.offset.y; return p ? { x: p.x + (x - p.x) * a, y: p.y + (y - p.y) * a } : { x, y }; }),
      };
      const cv = canvas.current, g = cv?.getContext('2d');
      if (g && cv) {
        if (scene.current) { follow(cam, st, tw, cv.width, cv.height, !snapped); snapped = true; draw(g, st, scene.current, cv.width, cv.height, cam, tw, now / 1000); }
        else { g.fillStyle = skyOf(world); g.fillRect(0, 0, cv.width, cv.height); }
      }
      const boost = Math.max(st.ball.speedTicks, st.ball.gravityTicks, st.ball.jumpTicks);
      const key = `${st.lives}|${st.rings}|${st.score}|${Math.ceil(boost / 30)}`;
      if (key !== lastHud) { lastHud = key; setHud({ lives: Math.max(0, st.lives), rings: st.rings, total: def.totalRings, score: st.score, boost }); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    if (import.meta.env.DEV) (window as unknown as { __bounce?: unknown }).__bounce = { state: () => state.current, keys: keys.current, phase: () => phaseRef.current };
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, []);

  // canvas size = the view in art px
  useEffect(() => { const cv = canvas.current!; cv.width = L.vw; cv.height = L.vh; }, [L.vw, L.vh]);

  // keyboard, and pause when hidden
  useEffect(() => {
    const k = keys.current;
    const set = (e: KeyboardEvent, on: boolean) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === 'ArrowLeft' || key === 'a') k.left = on;
      else if (key === 'ArrowRight' || key === 'd') k.right = on;
      else if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'z') k.jump = on;
      else return false;
      return true;
    };
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) { if (phaseRef.current === 'play') { setPhase('paused'); play('tap'); } else if (phaseRef.current === 'paused') setPhase('play'); return; }
      if (set(e, true)) { e.preventDefault(); updateHeld(); }
    };
    const up = (e: KeyboardEvent) => { if (set(e, false)) updateHeld(); };
    const vis = () => { if (document.hidden && phaseRef.current === 'play') setPhase('paused'); };
    const blur = () => { k.left = k.right = k.jump = false; touches.current.clear(); updateHeld(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis); };
  }, []);
  const updateHeld = () => {
    const k = keys.current, z = [...touches.current.values()];
    const nx = { l: k.left || z.includes('l'), r: k.right || z.includes('r'), j: k.jump || z.includes('j') };
    setHeld((o) => (o.l === nx.l && o.r === nx.r && o.j === nx.j ? o : nx));
  };
  const zoneOf = (e: PointerEvent): Zone => {
    const { rot, s, vw, pad } = Lr.current;
    const ax = (rot ? e.clientY : e.clientX) / s;
    if (ax > vw * 0.5) return 'j';
    return ax < pad.l + 33 ? 'l' : 'r';
  };
  const onDown = (e: PointerEvent) => {
    if (phaseRef.current !== 'play') return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    touches.current.set(e.pointerId, zoneOf(e)); updateHeld();
  };
  const onMove = (e: PointerEvent) => { const was = touches.current.get(e.pointerId); if (!was) return; const z = zoneOf(e); if (z !== was) { touches.current.set(e.pointerId, z); updateHeld(); } };
  const onUp = (e: PointerEvent) => { if (touches.current.delete(e.pointerId)) updateHeld(); };

  const { vw, vh, pad, s } = L;
  const next = n < LEVELS.length ? n + 1 : null;
  return (
    <div style={{ position: 'absolute', inset: 0, background: skyOf(world) }}>
      <canvas ref={canvas} aria-label={`Bounce, level ${n}: ${NAMES[n - 1]}`} style={{ position: 'absolute', left: 0, top: 0, width: `${vw * s}px`, height: `${vh * s}px`, imageRendering: 'pixelated' }} />
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', left: `${pad.l}px`, top: `${pad.t}px`, display: 'flex', gap: '8px' }}>
          <Chip label={`${hud.lives} spare balls`} style={{ gap: '2px' }}>{Array.from({ length: Math.max(3, hud.lives) }, (_, i) => <Dot key={i} on={i < hud.lives} colour={colour} />)}</Chip>
          <Chip label={`${hud.total - hud.rings} hoops to go`} style={{ gap: '2px' }}>
            <Px grid={HOOP} colours={{ Y: '#FFD86A' }} /><span class="db-t" style={{ fontSize: '10px' }}>{hud.rings}/{hud.total}</span>
          </Chip>
          <Chip label={`score ${hud.score}`}><span class="db-t" style={{ fontSize: '10px', minWidth: '30px', textAlign: 'right' }}>{hud.score}</span></Chip>
          {hud.boost > 0 && <Chip face={BUTTER} label="power-up"><span style={{ width: `${Math.ceil(hud.boost / 10)}px`, height: '4px', background: '#E7B443', boxShadow: `0 0 0 1px ${INK}` }} /></Chip>}
        </div>
        <div style={{ position: 'absolute', right: `${pad.r}px`, top: `${pad.t}px`, display: 'flex', gap: '8px' }}>
          <Chip face={PINK} style={{ boxShadow: `${raised()}, inset 0 -2px 0 0 ${PINK_D}` }}><span class="db-t">{n} · {NAMES[n - 1]}</span></Chip>
          <Btn label="Pause" onClick={() => { if (phaseRef.current === 'play') { setPhase('paused'); play('tap'); } }} style={{ width: '16px', height: '16px', pointerEvents: 'auto' }}><Px grid={ICON.pause} /></Btn>
        </div>
        <Pad x={pad.l} y={vh - pad.b - 28} on={held.l}><Px grid={ICON.left} /></Pad>
        <Pad x={pad.l + 36} y={vh - pad.b - 28} on={held.r}><Px grid={ICON.left} style={{ transform: 'scaleX(-1)' }} /></Pad>
        <Pad x={vw - pad.r - 38} y={vh - pad.b - 34} w={38} h={34} pink on={held.j}>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}><Px grid={ICON.up} /><span class="db-t" style={{ fontSize: '8px', lineHeight: '8px', fontWeight: 600 }}>Jump</span></span>
        </Pad>
        {phase === 'paused' && (
          <Panel title="Paused">
            <Btn pink onClick={() => { play('tap'); setPhase('play'); }} style={{ height: '18px', width: '100%' }}><Px grid={ICON.play} /><span class="db-t">Resume</span></Btn>
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <Btn onClick={() => onPlay(n)} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.replay} /><span class="db-t">Restart</span></Btn>
              <Btn onClick={onMenu} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.home} /><span class="db-t">Levels</span></Btn>
            </div>
          </Panel>
        )}
        {phase === 'over' && (
          <Panel title="Popped!">
            <span class="db-t" style={{ fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center', whiteSpace: 'normal', lineHeight: '11px' }}>Out of balls · {hud.rings} of {hud.total} hoops</span>
            <Btn pink onClick={() => onPlay(n)} style={{ height: '18px', width: '100%' }}><Px grid={ICON.replay} /><span class="db-t">Try again</span></Btn>
            <Btn onClick={onMenu} style={{ height: '16px', width: '100%' }}><Px grid={ICON.home} /><span class="db-t">Levels</span></Btn>
          </Panel>
        )}
        {phase === 'clear' && result && (
          <Panel title={next ? 'Level clear!' : 'You beat Bounce!'}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span class="db-t">Score</span><span class="db-t" style={{ color: PINK_D, fontSize: '12px' }}>{result.score}</span>{result.best && <span class="db-t" style={{ color: PINK_D }}>Best!</span>}</div>
            {next !== null
              ? <Btn pink onClick={() => onPlay(next)} style={{ height: '18px', width: '100%' }}><span class="db-t">Next level</span><Px grid={ICON.next} /></Btn>
              : <Btn pink onClick={onMenu} style={{ height: '18px', width: '100%', background: BUTTER }}><span class="db-t">All done!</span></Btn>}
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <Btn onClick={() => onPlay(n)} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.replay} /><span class="db-t">Again</span></Btn>
              <Btn onClick={onMenu} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.home} /><span class="db-t">Levels</span></Btn>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}
export const isLevelCleared = isCleared;

const HOOP = ['..KKK..', '.KYYYK.', 'KY...YK', 'KY...YK', 'KY...YK', '.KYYYK.', '..KKK..'];
const Dot = ({ on, colour }: { on: boolean; colour: string }) => (
  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: on ? colour : 'var(--shade-3)', boxShadow: `0 0 0 1px ${INK}` }} />
);
const Pad = ({ x, y, w = 28, h = 28, pink, on, children }: { x: number; y: number; w?: number; h?: number; pink?: boolean; on: boolean; children: preact.ComponentChildren }) => (
  <div aria-hidden="true" style={{
    position: 'absolute', left: `${x}px`, top: `${y + (on ? 2 : 0)}px`, width: `${w}px`, height: `${h}px`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: pink ? (on ? PINK_D : PINK) : on ? 'var(--shade)' : CREAM, opacity: 0.92,
    boxShadow: `0 -2px 0 0 ${INK}, 0 2px 0 0 ${INK}, -2px 0 0 0 ${INK}, 2px 0 0 0 ${INK}${on ? '' : `, 0 5px 0 0 ${INK}`}, inset 0 -3px 0 0 ${pink ? PINK_D : 'var(--shade-2)'}`,
  }}>{children}</div>
);
const Panel = ({ title, children }: { title: string; children: preact.ComponentChildren }) => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(90,58,87,.45)', pointerEvents: 'auto' }}>
    <div class="db-in" role="dialog" aria-label={title} style={{ width: '140px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '9px', padding: '10px 12px 12px', background: CREAM, boxShadow: raised(3) }}>
      <h2 class="db-t" style={{ margin: 0, fontSize: '12px', lineHeight: '14px' }}>{title}</h2>
      {children}
    </div>
  </div>
);
