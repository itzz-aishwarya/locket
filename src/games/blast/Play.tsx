// Playing a Color Blast place (decision 107): the canvas at a fixed 120 Hz, the HUD (hearts, lives, weapon, how much
// you've painted, the Rainbow meter), and the controls. Touch: under the left thumb an eight-way pad (run, aim up or
// diagonally, crouch); under the right, FIRE (hold to keep firing) and JUMP (down + JUMP drops through a ledge), and
// RAINBOW once the meter is full. Keyboard: arrows / WASD, Z / Space to jump, X / J to fire, C / K for the rainbow.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEFAULT_LOOK } from '../../avatar/catalog';
import { play, type Sfx } from '../../lib/sound';
import { useProfile } from '../../state/profile';
import type { Layout } from '../dash/Game';
import { buildHero } from '../dash/hero';
import { Btn, BUTTER, Chip, CREAM, ICON, INK, PINK, PINK_D, Px, raised } from '../dash/ui';
import { letterGrid, WEAPON_COLOUR } from './art';
import { PAL } from './scenery';
import { DT, type Ev, HEARTS, type Input, LIVES, newRun, NO_INPUT, paintPct, parseStage, type Run, setPaints, step, WEAPON_NAME, type Weapon } from './engine';
import { STAGES } from './levels';
import { recordClear, type Save } from './progress';
import { applySplats, draw, prerender, type Scene } from './render';

setPaints(Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v.paint])));

type Phase = 'play' | 'paused' | 'clear' | 'over';
type Hud = { lives: number; hearts: number; score: number; weapon: Weapon; paint: number; meter: number; boss: { name: string; hp: number; max: number } | null };
const SFX: Partial<Record<Ev, Sfx>> = { shoot: 'tap', pop: 'shoo', hurt: 'bump', die: 'bump', power: 'unlock', jump: 'step', bossDown: 'harvest', clear: 'win', arena: 'message', hit: 'push', rainbow: 'gift', ready: 'coins', block: 'push' };

export function Play({ L, n, save, onSave, onPlay, onMenu }: { L: Layout; n: number; save: Save; onSave: (s: Save) => void; onPlay: (n: number) => void; onMenu: () => void }) {
  const def = STAGES[n - 1];
  const st = useMemo(() => parseStage(def), [def]);
  const profile = useProfile();
  const hero = useMemo(() => buildHero(profile?.look ?? DEFAULT_LOOK), [profile?.look]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(newRun(st));
  const scene = useRef<Scene | null>(null);
  const Lr = useRef(L); Lr.current = L;
  const saveRef = useRef(save); saveRef.current = save;
  const phaseRef = useRef<Phase>('play');
  const [phase, setPhaseState] = useState<Phase>('play');
  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };
  const [hud, setHud] = useState<Hud>({ lives: LIVES, hearts: HEARTS, score: 0, weapon: 'basic', paint: 0, meter: 0, boss: null });
  const [result, setResult] = useState<{ score: number; best: boolean } | null>(null);
  const keys = useRef({ ...NO_INPUT });
  const stick = useRef({ id: -1, x: 0, y: 0 }); // the pad's thumb, as a direction (-1..1 each way)
  const buttons = useRef(new Map<number, 'jump' | 'fire' | 'rainbow'>());
  const pressed = useRef(false);
  const [held, setHeld] = useState({ dx: 0, dy: 0, jump: false, fire: false });
  useEffect(() => { if (scene.current) scene.current.hero = hero; }, [hero]);

  useEffect(() => {
    let raf = 0, alive = true, last = performance.now(), acc = 0, lastHud = '', lastShot = 0;
    const r = run.current;
    r.viewW = Lr.current.vw;
    scene.current = prerender(st, hero);
    const input = (): Input => {
      if (phaseRef.current !== 'play') { pressed.current = false; return NO_INPUT; }
      const k = keys.current, s = stick.current;
      const dx = s.id >= 0 ? s.x : 0, dy = s.id >= 0 ? s.y : 0;
      let jump = k.jump, fire = k.fire, rainbow = !!k.rainbow;
      buttons.current.forEach((b) => { if (b === 'jump') jump = true; else if (b === 'rainbow') rainbow = true; else fire = true; });
      const jp = pressed.current; pressed.current = false;
      // forgiving on a phone: a thumb anywhere right of the pad's centre runs forward (left needs a clearer push),
      // and aiming up or crouching needs a firm push up or down, so running isn't lost to a wobbly thumb
      return { left: k.left || dx < -0.22, right: k.right || dx > 0.06, up: k.up || dy < -0.5, down: k.down || dy > 0.55, jump: jump || jp, jumpPressed: jp, fire, rainbow };
    };
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (scene.current && phaseRef.current !== 'paused') {
        acc += dt; let first = true;
        while (acc >= DT) {
          acc -= DT;
          const inp = input(); if (!first) inp.jumpPressed = false; first = false;
          step(r, inp, DT);
          if (scene.current) applySplats(scene.current, r.splats);
        }
        for (const e of r.events) {
          if (e === 'shoot') { if (now - lastShot > 90) { play('tap'); lastShot = now; } }
          else if (SFX[e]) play(SFX[e]!);
          if (e === 'clear') { const res = recordClear(saveRef.current, n, r.score); onSave(res.save); setResult({ score: r.score, best: res.best }); setTimeout(() => alive && setPhase('clear'), 1400); }
          if (e === 'over') setTimeout(() => alive && setPhase('over'), 600);
        }
        r.events.length = 0;
      }
      const cv = canvas.current, g = cv?.getContext('2d');
      if (g && cv && scene.current) draw(g, r, scene.current, cv.width, cv.height);
      const b = r.boss && r.arenaLock && r.boss.state !== 'gone' ? { name: def.boss, hp: r.boss.hp, max: r.boss.max } : null;
      const pct = paintPct(r), meter = Math.floor(r.meter / 5) * 5;
      const key = `${r.lives}|${r.p.hearts}|${r.score}|${r.p.weapon}|${b ? b.hp : '-'}|${pct}|${meter}`;
      if (key !== lastHud) { lastHud = key; setHud({ lives: Math.max(0, r.lives), hearts: Math.max(0, r.p.hearts), score: r.score, weapon: r.p.weapon, paint: pct, meter, boss: b }); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    if (import.meta.env.DEV) (window as unknown as { __blast?: unknown }).__blast = { run: () => run.current, keys: keys.current, press: () => { pressed.current = true; }, phase: () => phaseRef.current };
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => { const cv = canvas.current!; cv.width = L.vw; cv.height = L.vh; run.current.viewW = L.vw; }, [L.vw, L.vh]);

  // keyboard
  useEffect(() => {
    const k = keys.current;
    const set = (e: KeyboardEvent, on: boolean) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === 'ArrowLeft' || key === 'a') k.left = on;
      else if (key === 'ArrowRight' || key === 'd') k.right = on;
      else if (key === 'ArrowUp' || key === 'w') k.up = on;
      else if (key === 'ArrowDown' || key === 's') k.down = on;
      else if (key === ' ' || key === 'z') { if (on && !k.jump && !e.repeat) pressed.current = true; k.jump = on; }
      else if (key === 'x' || key === 'j') k.fire = on;
      else if (key === 'c' || key === 'k') k.rainbow = on;
      else return false;
      return true;
    };
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) { if (phaseRef.current === 'play') { setPhase('paused'); play('tap'); } else if (phaseRef.current === 'paused') setPhase('play'); return; }
      if (set(e, true)) { e.preventDefault(); sync(); }
    };
    const up = (e: KeyboardEvent) => { if (set(e, false)) sync(); };
    const vis = () => { if (document.hidden && phaseRef.current === 'play') setPhase('paused'); };
    const blur = () => { Object.assign(k, NO_INPUT); stick.current.id = -1; buttons.current.clear(); sync(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis); };
  }, []);
  const sync = () => {
    const s = stick.current, b = [...buttons.current.values()], k = keys.current;
    const n2 = { dx: s.id >= 0 ? (s.x > 0.06 ? 1 : s.x < -0.22 ? -1 : 0) : (k.right ? 1 : 0) - (k.left ? 1 : 0), dy: s.id >= 0 ? (s.y > 0.55 ? 1 : s.y < -0.5 ? -1 : 0) : (k.down ? 1 : 0) - (k.up ? 1 : 0), jump: k.jump || b.includes('jump'), fire: k.fire || b.includes('fire') };
    setHeld((o) => (o.dx === n2.dx && o.dy === n2.dy && o.jump === n2.jump && o.fire === n2.fire ? o : n2));
  };

  // touch: where the pad and buttons are, in art px of the landscape box
  const { vw, vh, pad, s } = L;
  const PAD = { cx: pad.l + 32, cy: vh - pad.b - 32, r: 30 };
  const JUMP = { x: vw - pad.r - 38, y: vh - pad.b - 34, w: 38, h: 34 };
  const FIRE = { x: JUMP.x - 44, y: vh - pad.b - 34, w: 38, h: 34 };
  const RAINBOW = { x: FIRE.x, y: FIRE.y - 34, w: 82, h: 24 };
  const zone = (a: { x: number; y: number }): 'jump' | 'fire' | 'rainbow' => (hud.meter >= 100 && a.y < RAINBOW.y + RAINBOW.h + 2 && a.y > RAINBOW.y - 6 ? 'rainbow' : a.x >= JUMP.x - 3 ? 'jump' : 'fire');
  const toArt = (e: PointerEvent) => { const { rot, s: sc, winW } = Lr.current; return { x: (rot ? e.clientY : e.clientX) / sc, y: (rot ? winW - e.clientX : e.clientY) / sc }; };
  const aimStick = (x: number, y: number) => { const dx = (x - PAD.cx) / PAD.r, dy = (y - PAD.cy) / PAD.r, d = Math.hypot(dx, dy); stick.current.x = d > 1 ? dx / d : dx; stick.current.y = d > 1 ? dy / d : dy; };
  const onDown = (e: PointerEvent) => {
    if (phaseRef.current !== 'play') return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const a = toArt(e);
    if (a.x < vw * 0.45) { stick.current.id = e.pointerId; aimStick(a.x, a.y); }
    else { const b = zone(a); buttons.current.set(e.pointerId, b); if (b === 'jump') pressed.current = true; }
    sync();
  };
  const onMove = (e: PointerEvent) => {
    const a = toArt(e);
    if (e.pointerId === stick.current.id) { aimStick(a.x, a.y); sync(); return; }
    const was = buttons.current.get(e.pointerId);
    if (!was) return;
    const b = zone(a);
    if (b !== was) { buttons.current.set(e.pointerId, b); if (b === 'jump') pressed.current = true; sync(); }
  };
  const onUp = (e: PointerEvent) => { if (e.pointerId === stick.current.id) stick.current.id = -1; buttons.current.delete(e.pointerId); sync(); };

  const next = n < STAGES.length ? n + 1 : null;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#2A2236' }}>
      <canvas ref={canvas} aria-label={`Color Blast, place ${n}: ${def.name}`} style={{ position: 'absolute', left: 0, top: 0, width: `${vw * s}px`, height: `${vh * s}px`, imageRendering: 'pixelated' }} />
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', left: `${pad.l}px`, top: `${pad.t}px`, display: 'flex', gap: '8px' }}>
          <Chip label={`${hud.hearts} of ${HEARTS} hearts, ${hud.lives} spare lives`} style={{ gap: '2px' }}>
            {Array.from({ length: HEARTS }, (_, i) => <Px key={`${i}${i < hud.hearts}`} grid={ICON.heart} colours={{ Y: i < hud.hearts ? '#FFD86A' : 'var(--shade-3)', H: i < hud.hearts ? 'var(--pink-hot)' : 'var(--shade-3)', W: i < hud.hearts ? '#FFC2D6' : 'var(--shade-3)' }} />)}
            <span class="db-t" style={{ marginLeft: '2px' }}>×{hud.lives}</span>
          </Chip>
          <Chip face={WEAPON_COLOUR[hud.weapon]} label={`weapon: ${WEAPON_NAME[hud.weapon]}`}><Px grid={letterGrid(hud.weapon)} /><span class="db-t">{WEAPON_NAME[hud.weapon]}</span></Chip>
          <Chip label={`painted ${hud.paint} percent`}><span class="db-t" style={{ color: PAL[def.place].paint[0] }}>■</span><span class="db-t">{hud.paint}%</span></Chip>
          <Chip label={`rainbow meter ${hud.meter} percent`} style={{ gap: '1px' }}>{PAL[def.place].paint.map((c, i) => <span key={c} style={{ width: '5px', height: '6px', background: hud.meter >= (i + 1) * (100 / 6) - 0.5 ? c : 'var(--shade-3)', boxShadow: `0 0 0 1px ${INK}` }} />)}</Chip>
          {hud.boss && (
            <Chip face="#EFE6F7" label={`${hud.boss.name}: ${hud.boss.hp} of ${hud.boss.max}`}>
              <span class="db-t">{hud.boss.name}</span>
              <span style={{ width: '50px', height: '5px', background: 'var(--shade-3)', boxShadow: `0 0 0 1px ${INK}`, position: 'relative' }}><span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(hud.boss.hp / hud.boss.max) * 100}%`, background: 'var(--pink-hot)' }} /></span>
            </Chip>
          )}
        </div>
        <div style={{ position: 'absolute', right: `${pad.r}px`, top: `${pad.t}px`, display: 'flex', gap: '8px' }}>
          <Chip face={PINK} style={{ boxShadow: `${raised()}, inset 0 -2px 0 0 ${PINK_D}` }}><span class="db-t">{n} · {def.name}</span></Chip>
          <Btn label="Pause" onClick={() => { if (phaseRef.current === 'play') { setPhase('paused'); play('tap'); } }} style={{ width: '16px', height: '16px', pointerEvents: 'auto' }}><Px grid={ICON.pause} /></Btn>
        </div>
        {/* the pad: a ring with four arrows; the thumb dot shows where you're pushing */}
        <div aria-hidden="true" style={{ position: 'absolute', left: `${PAD.cx - PAD.r}px`, top: `${PAD.cy - PAD.r}px`, width: `${PAD.r * 2}px`, height: `${PAD.r * 2}px`, borderRadius: '50%', background: 'rgba(255,246,248,.55)', boxShadow: `0 0 0 2px ${INK}` }}>
          {([[0, -1, 0], [1, 0, 90], [0, 1, 180], [-1, 0, 270]] as const).map(([x, y, rot]) => (
            <span key={rot} style={{ position: 'absolute', left: `${PAD.r + x * 17 - 4}px`, top: `${PAD.r + y * 17 - 4}px`, display: 'flex', transform: `rotate(${rot}deg)`, opacity: (x && held.dx === x) || (y && held.dy === y) ? 1 : 0.45 }}><Px grid={ICON.up} style={{ width: '9px', height: '8px' }} /></span>
          ))}
          <span style={{ position: 'absolute', left: `${PAD.r - 7 + held.dx * 9}px`, top: `${PAD.r - 7 + held.dy * 9}px`, width: '14px', height: '14px', borderRadius: '50%', background: CREAM, boxShadow: `0 0 0 2px ${INK}` }} />
        </div>
        {hud.meter >= 100 && (
          <div class="db-pop" aria-hidden="true" style={{ position: 'absolute', left: `${RAINBOW.x}px`, top: `${RAINBOW.y}px`, width: `${RAINBOW.w}px`, height: `${RAINBOW.h}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(90deg, ${PAL[def.place].paint.join(', ')})`, boxShadow: `0 -2px 0 0 ${INK}, 0 2px 0 0 ${INK}, -2px 0 0 0 ${INK}, 2px 0 0 0 ${INK}, 0 4px 0 0 ${INK}` }}>
            <span class="db-t" style={{ color: '#FFFFFF', textShadow: `1px 0 ${INK}, -1px 0 ${INK}, 0 1px ${INK}, 0 -1px ${INK}` }}>Rainbow!</span>
          </div>
        )}
        <Pad x={FIRE.x} y={FIRE.y} w={FIRE.w} h={FIRE.h} gold on={held.fire}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}><Px grid={ICON.star} /><span class="db-t" style={{ fontSize: '8px', lineHeight: '8px', fontWeight: 600 }}>Fire</span></span></Pad>
        <Pad x={JUMP.x} y={JUMP.y} w={JUMP.w} h={JUMP.h} pink on={held.jump}><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}><Px grid={ICON.up} /><span class="db-t" style={{ fontSize: '8px', lineHeight: '8px', fontWeight: 600 }}>Jump</span></span></Pad>
        {phase === 'paused' && (
          <Panel title="Paused">
            <Btn pink onClick={() => { play('tap'); setPhase('play'); }} style={{ height: '18px', width: '100%' }}><Px grid={ICON.play} /><span class="db-t">Resume</span></Btn>
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <Btn onClick={() => onPlay(n)} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.replay} /><span class="db-t">Restart</span></Btn>
              <Btn onClick={onMenu} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.home} /><span class="db-t">Places</span></Btn>
            </div>
          </Panel>
        )}
        {phase === 'over' && (
          <Panel title="Out of lives!">
            <span class="db-t" style={{ fontWeight: 600, color: 'var(--ink-2)' }}>Score {hud.score}</span>
            <Btn pink onClick={() => onPlay(n)} style={{ height: '18px', width: '100%' }}><Px grid={ICON.replay} /><span class="db-t">Try again</span></Btn>
            <Btn onClick={onMenu} style={{ height: '16px', width: '100%' }}><Px grid={ICON.home} /><span class="db-t">Places</span></Btn>
          </Panel>
        )}
        {phase === 'clear' && result && (
          <Panel title={next ? 'Colour restored!' : 'The Gloom is gone!'}>
            <span class="db-t" style={{ color: 'var(--ink-2)' }}>Painted {hud.paint}%</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span class="db-t">Score</span><span class="db-t" style={{ color: PINK_D, fontSize: '12px' }}>{result.score}</span>{result.best && <span class="db-t" style={{ color: PINK_D }}>Best!</span>}</div>
            {next !== null
              ? <Btn pink onClick={() => onPlay(next)} style={{ height: '18px', width: '100%' }}><span class="db-t">Next place</span><Px grid={ICON.next} /></Btn>
              : <Btn pink onClick={onMenu} style={{ height: '18px', width: '100%', background: BUTTER }}><span class="db-t">All done!</span></Btn>}
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <Btn onClick={() => onPlay(n)} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.replay} /><span class="db-t">Again</span></Btn>
              <Btn onClick={onMenu} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.home} /><span class="db-t">Places</span></Btn>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

const Pad = ({ x, y, w = 28, h = 28, pink, gold, on, children }: { x: number; y: number; w?: number; h?: number; pink?: boolean; gold?: boolean; on: boolean; children: preact.ComponentChildren }) => (
  <div aria-hidden="true" style={{
    position: 'absolute', left: `${x}px`, top: `${y + (on ? 2 : 0)}px`, width: `${w}px`, height: `${h}px`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: gold ? (on ? '#E7B443' : BUTTER) : pink ? (on ? PINK_D : PINK) : on ? 'var(--shade)' : CREAM, opacity: 0.92,
    boxShadow: `0 -2px 0 0 ${INK}, 0 2px 0 0 ${INK}, -2px 0 0 0 ${INK}, 2px 0 0 0 ${INK}${on ? '' : `, 0 5px 0 0 ${INK}`}, inset 0 -3px 0 0 ${gold ? '#E7B443' : pink ? PINK_D : 'var(--shade-2)'}`,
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
