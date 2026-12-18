// Playing a level: the canvas (stepped at a fixed 120 Hz, drawn every frame), the HUD as pixel chips, the touch
// controls (hold ◀ / ▶ with one thumb while tapping JUMP with the other, SHOOT beside it with the Star Shot power; arrows /
// A-D + Space / W / Up and X / F / Shift on a keyboard), the castle finish (tap to skip it), and the pause, level-clear
// and out-of-hearts panels.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEFAULT_LOOK } from '../../avatar/catalog';
import { play, type Sfx } from '../../lib/sound';
import { useProfile } from '../../state/profile';
import { loadArt, type World, WORLDS, piecesOf, skyOf, wordsOf } from './assets';
import { clampCam, DT, type Ev, HW, type Input, LIVES, newRun, parseLevel, type Power, type Run, starsFor, step } from './engine';
import type { Layout } from './Game';
import { buildHero, buildMate } from './hero';
import { LEVELS, bossName, levelName } from './levels';
import { bankHearts, fmtTime, recordClear, type Result, type Save } from './progress';
import { draw, prerender, type Scene } from './render';
import { Btn, BUTTER, Chip, CREAM, ICON, INK, PINK, PINK_D, Px, raised, ring, Sprite } from './ui';

type Phase = 'play' | 'paused' | 'clear' | 'over';
type Zone = 'l' | 'r' | 'j' | 's';
type Hud = { hearts: number; lockets: boolean[]; time: number; lives: number; power: Power; boss: { name: string; hp: number; max: number } | null };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const SFX: Partial<Record<Ev, Sfx>> = { jump: 'step', djump: 'step', heart: 'coins', locket: 'gift', stomp: 'shoo', hurt: 'bump', die: 'bump', bump: 'push', gift: 'push', power: 'unlock', clear: 'win', checkpoint: 'plant', life: 'harvest', bossHit: 'shoo', bossDown: 'harvest', arena: 'message', shoot: 'tap', door: 'push', meet: 'gift' };

export function Play({ L, idx, save, onSave, onPlay, onMap, onExit }: { L: Layout; idx: number; save: Save; onSave: (s: Save) => void; onPlay: (idx: number) => void; onMap: () => void; onExit: () => void }) {
  const def = LEVELS[idx];
  const lv = useMemo(() => parseLevel(def), [def]);
  const profile = useProfile();
  const hero = useMemo(() => buildHero(profile?.look ?? DEFAULT_LOOK), [profile?.look]);
  const mate = useMemo(() => buildMate(profile?.look ?? DEFAULT_LOOK), [profile?.look]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(newRun(lv));
  const scene = useRef<Scene | null>(null);
  const Lr = useRef(L); Lr.current = L;
  const saveRef = useRef(save); saveRef.current = save;
  const phaseRef = useRef<Phase>('play');
  const [phase, setPhaseState] = useState<Phase>('play');
  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };
  const P = piecesOf(def.world), W = wordsOf(def.world);
  const [hud, setHud] = useState<Hud>({ hearts: 0, lockets: lv.lockets.map(() => false), time: 0, lives: LIVES, power: 'none', boss: null });
  const [result, setResult] = useState<Result | null>(null);
  const [lostLife, setLostLife] = useState(0);
  const keys = useRef({ left: false, right: false, jump: false, fire: false });
  const finished = useRef(false);
  const touches = useRef(new Map<number, Zone>());
  const pressed = useRef(false);
  const [held, setHeld] = useState({ l: false, r: false, j: false, s: false });
  const banked = useRef(false);

  // the hero follows the player's look
  useEffect(() => { if (scene.current) { scene.current.hero = hero; scene.current.mate = mate; } }, [hero, mate]);

  // canvas size = the view in art px; the run's camera knows how wide the view is
  useEffect(() => {
    const cv = canvas.current!;
    cv.width = L.vw; cv.height = L.vh;
    const r = run.current;
    r.viewW = L.vw;
    r.camX = clampCam(r, r.camX);
  }, [L.vw, L.vh]);

  const bank = () => { if (!banked.current && phaseRef.current !== 'clear') { banked.current = true; onSave(bankHearts(saveRef.current, run.current.heartsGot)); } };

  // the loop: input → fixed steps → events → draw; stopped on unmount, frozen while paused
  useEffect(() => {
    let raf = 0, alive = true, last = performance.now(), acc = 0, lastCoin = 0, lastHud = '';
    const r = run.current;
    r.viewW = Lr.current.vw;
    r.camX = clampCam(r, r.hero.x + HW / 2 - r.viewW / 2);
    const still = reduced();
    loadArt(def.world).then((art) => { if (alive) scene.current = { lv, still: prerender(lv, art), art, hero, mate }; }).catch(() => { /* offline: the sky colour shows */ });

    const input = (): Input => {
      if (phaseRef.current !== 'play') { pressed.current = false; return { left: false, right: false, jump: false, jumpPressed: false }; }
      const k = keys.current;
      let left = k.left, right = k.right, jump = k.jump, fire = k.fire;
      touches.current.forEach((z) => { if (z === 'l') left = true; else if (z === 'r') right = true; else if (z === 's') fire = true; else jump = true; });
      const jp = pressed.current;
      pressed.current = false;
      return { left, right, jump: jump || jp, jumpPressed: jp, fire };
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const ph = phaseRef.current;
      if (scene.current && ph !== 'paused') {
        acc += dt;
        let first = true;
        while (acc >= DT) {
          acc -= DT;
          const inp = input();
          if (!first) inp.jumpPressed = false;
          first = false;
          step(r, inp, DT);
        }
        for (const e of r.events) {
          if (e === 'heart') { if (now - lastCoin > 70) { play('coins'); lastCoin = now; } }
          else if (SFX[e]) play(SFX[e]!);
          if (e === 'hurt' || e === 'die') setLostLife((n) => n + 1);
          if (e === 'home' && alive) finish();
          if (e === 'over') setTimeout(() => { if (alive) { bank(); setPhase('over'); } }, 400);
          if (e === 'bossHit' || e === 'bossDown') setTimeout(() => play('bump'), 80);
        }
        r.events.length = 0;
      }
      const cv = canvas.current, g = cv?.getContext('2d');
      if (g && cv) {
        if (scene.current) draw(g, r, scene.current, cv.width, cv.height, still);
        else { g.fillStyle = skyOf(def.world); g.fillRect(0, 0, cv.width, cv.height); }
      }
      // the HUD only re-renders when something on it changes
      const b = r.boss && r.arenaLock && r.boss.state !== 'gone' ? { name: bossName(def), hp: r.boss.hp, max: r.boss.max } : null;
      const t = Math.floor(r.time);
      const key = `${r.heartsGot}|${r.lockets.map((l) => (l.got ? 1 : 0)).join('')}|${t}|${r.lives}|${r.hero.power}|${b ? b.hp : '-'}`;
      if (key !== lastHud) { lastHud = key; setHud({ hearts: r.heartsGot, lockets: r.lockets.map((l) => l.got), time: t, lives: r.lives, power: r.hero.power, boss: b }); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // development: lets a headless test drive the game step by step
    if (import.meta.env.DEV) (window as unknown as { __dash?: unknown }).__dash = { run: r, keys: keys.current, press: () => { pressed.current = true; }, phase: () => phaseRef.current };
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, []);

  // the finish can only be skipped once your prince or princess has come out (a jump press while grabbing the pole
  // used to skip the whole scene straight to the panel)
  const canSkip = () => { const w = run.current.win; return !!w && (w.stage === 'meet' || w.stage === 'done'); };
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    const r = run.current;
    const { save: s2, res } = recordClear(saveRef.current, { id: def.id, stars: starsFor(r), lockets: r.lockets.map((l) => l.got), time: r.time, hearts: r.heartsGot });
    onSave(s2);
    setResult(res);
    setPhase('clear');
  };

  // keyboard, and pause when the app is hidden
  useEffect(() => {
    const k = keys.current;
    const set = (e: KeyboardEvent, on: boolean) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === 'ArrowLeft' || key === 'a') k.left = on;
      else if (key === 'ArrowRight' || key === 'd') k.right = on;
      else if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'z') { if (on && !k.jump && !e.repeat) pressed.current = true; k.jump = on; if (on && canSkip()) finish(); }
      else if (key === 'x' || key === 'f' || key === 'Shift' || key === 'Enter') { k.fire = on; if (on && canSkip()) finish(); }
      else return false;
      return true;
    };
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'Escape' || e.key === 'p') && !e.repeat) { if (phaseRef.current === 'play') { setPhase('paused'); play('tap'); } else if (phaseRef.current === 'paused') setPhase('play'); return; }
      if (set(e, true)) { e.preventDefault(); updateHeld(); }
    };
    const up = (e: KeyboardEvent) => { if (set(e, false)) updateHeld(); };
    const vis = () => { if (document.hidden && phaseRef.current === 'play') setPhase('paused'); };
    const blur = () => { k.left = k.right = k.jump = k.fire = false; touches.current.clear(); updateHeld(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis); };
  }, []);

  const updateHeld = () => {
    const k = keys.current, z = [...touches.current.values()];
    const n = { l: k.left || z.includes('l'), r: k.right || z.includes('r'), j: k.jump || z.includes('j'), s: k.fire || z.includes('s') };
    setHeld((o) => (o.l === n.l && o.r === n.r && o.j === n.j && o.s === n.s ? o : n));
  };

  // touch: the left half steers (◀ / ▶ by where your thumb is), the right half jumps; with the Star Shot power, the
  // bottom of the right half just left of JUMP shoots. Several fingers at once.
  const zoneOf = (e: PointerEvent): Zone => {
    const { rot, s, vw, vh, pad, winW } = Lr.current;
    const ax = (rot ? e.clientY : e.clientX) / s; // the landscape box's x in art px (turned: the screen's y)
    const ay = (rot ? winW - e.clientX : e.clientY) / s;
    if (ax > vw * 0.5) return run.current.hero.power === 'shot' && ax < vw - pad.r - 41 && ay > vh - pad.b - 54 ? 's' : 'j';
    return ax < pad.l + 33 ? 'l' : 'r';
  };
  const onDown = (e: PointerEvent) => {
    if (phaseRef.current !== 'play') return;
    e.preventDefault();
    if (run.current.cleared > 0) { if (canSkip()) finish(); return; } // a tap skips the rest, once they've come out to meet you
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const z = zoneOf(e);
    touches.current.set(e.pointerId, z);
    if (z === 'j') pressed.current = true;
    updateHeld();
  };
  const onMove = (e: PointerEvent) => {
    const was = touches.current.get(e.pointerId);
    if (!was) return;
    const z = zoneOf(e);
    if (z === was) return;
    touches.current.set(e.pointerId, z);
    if (z === 'j') pressed.current = true;
    updateHeld();
  };
  const onUp = (e: PointerEvent) => { if (touches.current.delete(e.pointerId)) updateHeld(); };

  const { vw, vh, pad, s } = L;
  const worldNo = WORLDS.indexOf(def.world) + 1, levelNo = (idx % 4) + 1;
  const next = idx + 1 < LEVELS.length ? idx + 1 : null;
  const quit = (to: () => void) => { bank(); to(); };
  return (
    <div style={{ position: 'absolute', inset: 0, background: skyOf(def.world) }}>
      <canvas ref={canvas} aria-label={`Star Dash, level ${worldNo}-${levelNo}: ${levelName(def)}`} style={{ position: 'absolute', left: 0, top: 0, width: `${vw * s}px`, height: `${vh * s}px`, imageRendering: 'pixelated' }} />
      {/* the touch layer (under the HUD's own buttons) */}
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()}
        style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
        {/* top left: hearts, lockets, time */}
        <div style={{ position: 'absolute', left: `${pad.l}px`, top: `${pad.t}px`, display: 'flex', gap: '8px' }}>
          <Chip label={`${hud.hearts} ${W.hearts}`}><Sprite name={P.heart} style={{ marginLeft: '-1px' }} /><span class="db-t" style={{ fontSize: '10px' }}>×{hud.hearts}</span></Chip>
          <Chip label={`${hud.lockets.filter(Boolean).length} of 3 ${W.lockets}`} style={{ gap: '1px', padding: '0 1px' }}>
            {hud.lockets.map((g, i) => <span key={`${i}${g}`} class={g ? 'db-pop' : undefined} style={{ display: 'flex', margin: '-2px 0' }}><Sprite name={g ? P.locket : P.locket_empty} /></span>)}
          </Chip>
          <Chip label={`time ${fmtTime(hud.time)}`}><Px grid={ICON.clock} /><span class="db-t" style={{ fontSize: '10px', minWidth: '18px' }}>{fmtTime(hud.time)}</span></Chip>
          {hud.boss && (
            <Chip face="#EFE6F7" label={`${hud.boss.name}: ${hud.boss.hp} of ${hud.boss.max}`} style={{ gap: '2px' }}>
              <span class="db-t" style={{ marginRight: '2px' }}>{hud.boss.name}</span>
              {Array.from({ length: hud.boss.max }, (_, i) => <span key={`${i}-${i < hud.boss!.hp}`} class={i === hud.boss!.hp ? 'db-shake' : undefined}><Px grid={ICON.heart} colours={{ Y: i < hud.boss!.hp ? '#FFD86A' : '#D9CCE0', H: i < hud.boss!.hp ? 'var(--pink-hot)' : '#D9CCE0', W: i < hud.boss!.hp ? '#FFC2D6' : '#D9CCE0' }} /></span>)}
            </Chip>
          )}
        </div>
        {/* top right: life-hearts (and the power you hold), pause */}
        <div style={{ position: 'absolute', right: `${pad.r}px`, top: `${pad.t}px`, display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
          <Chip label={`${hud.lives} ${W.lives}`} style={{ gap: '2px' }}>
            {hud.power === 'shot' ? <Px grid={ICON.star} style={{ margin: '0 1px 0 -1px' }} /> : hud.power !== 'none' && <Sprite name={P[hud.power]} style={{ margin: '-2px 1px -2px -2px' }} />}
            {Array.from({ length: Math.max(LIVES, hud.lives) }, (_, i) => (
              <span key={`${i}-${i < hud.lives}-${lostLife}`} class={i === hud.lives ? 'db-shake' : undefined}><Px grid={ICON.heart} colours={{ Y: i < hud.lives ? '#FFD86A' : 'var(--shade-3)', H: i < hud.lives ? 'var(--pink-hot)' : 'var(--shade-3)', W: i < hud.lives ? '#FFC2D6' : 'var(--shade-3)' }} /></span>
            ))}
          </Chip>
          <Btn label="Pause" onClick={() => { if (phaseRef.current === 'play') { setPhase('paused'); play('tap'); } }} style={{ width: '16px', height: '16px', pointerEvents: 'auto' }}>
            <Px grid={ICON.pause} />
          </Btn>
        </div>
        {/* the level's name for a moment at the start */}
        <div class="db-banner" style={{ position: 'absolute', left: 0, right: 0, top: `${pad.t + 26}px`, display: hud.boss ? 'none' : 'flex', justifyContent: 'center' }}>
          <Chip face={PINK} style={{ boxShadow: `${raised()}, inset 0 -2px 0 0 ${PINK_D}` }}><span class="db-t">{worldNo}-{levelNo} · {levelName(def)}</span></Chip>
        </div>
        {/* the controls (drawn here; the touch layer underneath takes the touches) */}
        <Pad x={pad.l} y={vh - pad.b - 28} on={held.l}><Px grid={ICON.left} /></Pad>
        <Pad x={pad.l + 36} y={vh - pad.b - 28} on={held.r}><Px grid={ICON.left} style={{ transform: 'scaleX(-1)' }} /></Pad>
        <Pad x={vw - pad.r - 38} y={vh - pad.b - 34} w={38} h={34} pink on={held.j}>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}><Px grid={ICON.up} /><span class="db-t" style={{ fontSize: '8px', lineHeight: '8px', fontWeight: 600 }}>Jump</span></span>
        </Pad>
        {hud.power === 'shot' && (
          <Pad x={vw - pad.r - 38 - 38} y={vh - pad.b - 30} w={32} h={30} on={held.s} gold>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}><Px grid={ICON.star} /><span class="db-t" style={{ fontSize: '7px', lineHeight: '7px', fontWeight: 600 }}>Shoot</span></span>
          </Pad>
        )}

        {phase === 'paused' && (
          <Panel title="Paused">
            <Btn pink onClick={() => { play('tap'); setPhase('play'); }} style={{ height: '18px', width: '100%' }}><Px grid={ICON.play} /><span class="db-t">Resume</span></Btn>
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <Btn onClick={() => quit(() => onPlay(idx))} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.replay} /><span class="db-t">Restart</span></Btn>
              <Btn onClick={() => quit(onMap)} style={{ height: '16px', flex: '1 1 0' }}><Px grid={ICON.home} /><span class="db-t">Map</span></Btn>
            </div>
            <Btn onClick={() => quit(onExit)} style={{ height: '16px', width: '100%' }}><Px grid={ICON.back} /><span class="db-t">Quit to Games</span></Btn>
          </Panel>
        )}
        {phase === 'over' && (
          <Panel title={W.out}>
            <span class="db-t" style={{ fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center', whiteSpace: 'normal', lineHeight: '11px' }}>You found {hud.hearts} hearts · have another go!</span>
            <Btn pink onClick={() => onPlay(idx)} style={{ height: '18px', width: '100%' }}><Px grid={ICON.replay} /><span class="db-t">Try again</span></Btn>
            <Btn onClick={onMap} style={{ height: '16px', width: '100%' }}><Px grid={ICON.home} /><span class="db-t">Map</span></Btn>
          </Panel>
        )}
        {phase === 'clear' && result && (
          <Clear world={def.world} vw={vw} vh={vh} res={result} total={run.current.heartsTotal} par={def.par} next={next} onNext={() => next !== null && onPlay(next)} onReplay={() => onPlay(idx)} onMap={onMap} />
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

/** A cream panel in the middle of the view, over a soft plum dim. */
const Panel = ({ title, children }: { title: string; children: preact.ComponentChildren }) => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(90,58,87,.45)', pointerEvents: 'auto' }}>
    <div class="db-in" role="dialog" aria-label={title} style={{ width: '132px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '9px', padding: '10px 12px 12px', background: CREAM, boxShadow: raised(3) }}>
      <h2 class="db-t" style={{ margin: 0, fontSize: '12px', lineHeight: '14px' }}>{title}</h2>
      {children}
    </div>
  </div>
);

const BigStar = ({ on, size, delay }: { on: boolean; size: number; delay: number }) => (
  <span class="db-pop" style={{ display: 'flex', animationDelay: `${delay}s` }}>
    <Px grid={ICON.star} colours={{ Y: on ? '#FFD86A' : '#E9DFEA', W: on ? '#FFF1B8' : '#F4EEF4' }} style={{ width: `${size}px`, height: `${size}px` }} />
  </span>
);

function Clear({ world, vw, vh, res, total, par, next, onNext, onReplay, onMap }: { world: World; vw: number; vh: number; res: Result; total: number; par: number; next: number | null; onNext: () => void; onReplay: () => void; onMap: () => void }) {
  const P = piecesOf(world), W = wordsOf(world);
  const row = { display: 'flex', alignItems: 'center', gap: '6px', height: '22px', borderBottom: '1px solid #F2E4EA' } as const;
  const top = Math.max(26, Math.round((vh - 150) / 2));
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(90,58,87,.45)', pointerEvents: 'auto' }}>
      <div class="db-in" role="dialog" aria-label="Level clear" style={{ position: 'absolute', left: `${Math.round(vw / 2 - 99)}px`, top: `${top}px`, width: '198px', padding: '18px 14px 10px', background: CREAM, boxShadow: raised(4) }}>
        {/* the ribbon */}
        <div style={{ position: 'absolute', left: '24px', right: '24px', top: '-12px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pink-mid)', boxShadow: `${ring()}, inset 0 1px 0 0 #FFC2D6, inset 0 -2px 0 0 #E0789E` }}>
          <span class="db-t" style={{ fontSize: '11px', color: '#FFFFFF', textShadow: `1px 0 ${INK}, -1px 0 ${INK}, 0 1px ${INK}, 0 -1px ${INK}` }}>Level clear!</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '10px', height: '24px', marginBottom: '4px' }}>
          <BigStar on={res.stars >= 1} size={18} delay={0.2} />
          <span style={{ marginBottom: '4px' }}><BigStar on={res.stars >= 2} size={22} delay={0.45} /></span>
          <BigStar on={res.stars >= 3} size={18} delay={0.7} />
        </div>
        <div style={row}>
          <Sprite name={P.heart} /><span class="db-t" style={{ flex: '1 1 auto' }}>{W.Hearts}</span>
          <span class="db-t" style={{ color: PINK_D }}>{res.hearts}/{total}</span>
        </div>
        <div style={row}>
          <Sprite name={P.locket} style={{ margin: '0 -2px' }} /><span class="db-t" style={{ flex: '1 1 auto' }}>{W.Lockets}</span>
          {res.lockets.map((g, i) => <Sprite key={i} name={g ? P.locket : P.locket_empty} style={{ margin: '0 -1px' }} />)}
        </div>
        <div style={row}>
          <span style={{ width: '12px', display: 'flex', justifyContent: 'center' }}><Px grid={ICON.clock} /></span><span class="db-t" style={{ flex: '1 1 auto' }}>Time</span>
          {res.bestTime && <span class="db-t" style={{ color: PINK_D }}>Best!</span>}
          <span class="db-t" title={`par ${fmtTime(par)}`}>{fmtTime(res.time)}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
          <Btn label="Play again" onClick={onReplay} style={{ width: '20px', height: '14px' }}><Px grid={ICON.replay} /></Btn>
          <Btn label="Map" onClick={onMap} style={{ width: '20px', height: '14px' }}><Px grid={ICON.home} /></Btn>
          <span style={{ flex: '1 1 auto' }} />
          {next !== null
            ? <Btn pink onClick={onNext} style={{ height: '14px', padding: '0 7px' }}><span class="db-t" style={{ fontSize: '10px' }}>Next</span><Px grid={ICON.next} /></Btn>
            : <Btn pink onClick={onMap} style={{ height: '14px', padding: '0 7px', background: BUTTER }}><span class="db-t" style={{ fontSize: '10px' }}>All done!</span></Btn>}
        </div>
      </div>
    </div>
  );
}

