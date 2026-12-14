// Catch the Petals: the full-screen game. A pastel garden sky on a canvas (redrawn every frame), your own avatar holding a
// basket on top of it (moved by transform, not re-rendered), and the HUD and panels as ordinary pixel UI. Drag anywhere to
// slide, hold or tap a side to step, or use the arrow keys. Phases: start → 3-2-1 → play → over (pause when hidden).
import { useEffect, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { play } from '../../lib/sound';
import { useProfile } from '../../state/profile';
import { PixelIcon } from '../../ui/icons';
import { G, Header } from '../../ui/wrap/Wrap';
import { myBest, submitScore, thisWeek } from '../scores';
import { Board } from './Board';
import { drift, type Event, kinds, type Kind, LIVES, newWorld, size, step, type World } from './engine';
import { BASKET, colours, currentScene, INK, paint, PAUSE, type Scene, setScene, SPARKLE, things } from './sprites';

export const GAME_ID = 'petals';
type Phase = 'start' | 'count' | 'play' | 'paused' | 'over' | 'board';
type Result = { score: number; week: boolean; all: boolean };

// Layout (CSS px): the grass strip, your avatar at 2× (34×50 art px) and the basket held at its hands.
const GRASS = 44, AV_W = 68, AV_H = 100, BASKET_W = BASKET[0].length * 2, BASKET_TOP = 54;
const geometry = (h: number) => {
  const groundY = h - GRASS, avTop = groundY - AV_H + 6;
  return { groundY, avTop, catchY: avTop + BASKET_TOP + 2 };
};
const SPEED = 380; // px/s when holding a side or an arrow key
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A tiny seeded random, so the background's flowers stay put between redraws. */
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const mix = (a: string, b: string, k: number) => {
  const p = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(',')})`;
};

/** The still scenery: stepped sky bands, two rows of hills drawn in 4-px columns, and the grass with tiny flowers. */
function scenery(w: number, h: number, dpr: number, scene: Scene) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  const { groundY } = geometry(h);
  const bands = 9, bh = Math.ceil(groundY / bands / 4) * 4;
  const boy = scene === 'space';
  for (let i = 0; i < bands; i++) { g.fillStyle = boy ? mix('#121A3E', '#3B4686', i / (bands - 1)) : mix('#BFE3F5', '#FCE3EE', i / (bands - 1)); g.fillRect(0, i * bh, w, bh); }
  if (boy) { const rs = seeded(11); for (let i = 0; i < Math.round(w / 9); i++) { const x = Math.round(rs() * w / 3) * 3, y = Math.round(rs() * (groundY - 80) / 3) * 3; g.fillStyle = i % 3 ? '#FFFFFF' : '#9FC8EE'; g.fillRect(x, y, 3, 3); } }
  const hills = (colour: string, base: number, amp: number, freq: number, off: number) => {
    g.fillStyle = colour;
    for (let x = 0; x < w; x += 4) {
      const top = Math.round((base - amp * Math.abs(Math.sin(x * freq + off))) / 4) * 4;
      g.fillRect(x, top, 4, groundY - top + 4);
    }
  };
  hills(boy ? '#55658A' : '#DCEFCB', groundY - 70, 46, 0.009, 0.6);
  hills(boy ? '#3F4C70' : '#C6E6AE', groundY - 30, 34, 0.014, 2.1);
  g.fillStyle = boy ? '#A9B8CC' : '#A9D58F'; g.fillRect(0, groundY, w, h - groundY);
  g.fillStyle = boy ? '#7F8FB0' : '#95C97B'; g.fillRect(0, groundY, w, 4);
  if (boy) { const rc = seeded(5); for (let i = 0; i < Math.round(w / 40); i++) { const x = Math.round(rc() * (w - 12) / 3) * 3, y = Math.round((groundY + 8 + rc() * (h - groundY - 16)) / 3) * 3; g.fillStyle = '#7F8FB0'; g.fillRect(x, y, 12, 6); g.fillStyle = '#D8E3EE'; g.fillRect(x + 3, y - 3, 6, 3); } return c; }
  const r = seeded(7);
  for (let i = 0; i < Math.round(w / 26); i++) { // little flowers in the grass and on the near hill
    const x = Math.round((r() * (w - 6)) / 3) * 3, y = Math.round((groundY - 18 + r() * (h - groundY + 6)) / 3) * 3;
    const petal = ['var(--cream)', 'var(--pink)', '#FFD86A'][i % 3];
    g.fillStyle = petal; g.fillRect(x + 3, y, 3, 3); g.fillRect(x, y + 3, 9, 3); g.fillRect(x + 3, y + 6, 3, 3);
    g.fillStyle = i % 3 === 2 ? '#E9A94F' : '#FFD86A'; g.fillRect(x + 3, y + 3, 3, 3);
  }
  return c;
}

export function Game({ onExit }: { onExit: () => void }) {
  const profile = useProfile();
  const [scene, setSceneState] = useState<Scene>(currentScene);
  const space = scene === 'space';
  const [phase, setPhase] = useState<Phase>('start');
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, lives: LIVES, mult: 1 });
  const [combo, setCombo] = useState(0); // the "Combo ×n" pop, keyed so it replays
  const [result, setResult] = useState<Result | null>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });

  const phaseRef = useRef<Phase>('start');
  const go = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  const area = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLCanvasElement>(null); // the scenery, drawn once per size
  const canvas = useRef<HTMLCanvasElement>(null); // clouds, falling things and bursts, every frame (in front of you)
  const avatar = useRef<HTMLSpanElement>(null);
  const basket = useRef<HTMLSpanElement>(null); // in front of everything, so caught things drop into it
  const world = useRef<World>(newWorld(390, 600, 500, 560, BASKET_W / 2 + 4));
  const keys = useRef(new Set<number>()); // -1 left, +1 right
  const hold = useRef<{ id: number; x0: number; last: number; dir: number; moved: boolean; held: number } | null>(null);
  const onOver = useRef(() => {});

  // measure the play area: it fills whatever height the phone gives the column
  useEffect(() => {
    const el = area.current!;
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const { w, h } = dims;
    if (!w || !h) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), cv = canvas.current!, bk = back.current!;
    cv.width = bk.width = Math.round(w * dpr); cv.height = bk.height = Math.round(h * dpr);
    bk.getContext('2d')!.drawImage(scenery(w, h, dpr, scene), 0, 0);
    const wd = world.current, gm = geometry(h);
    Object.assign(wd, { w, h, groundY: gm.groundY, catchY: gm.catchY });
    wd.px = Math.min(w - AV_W / 2, Math.max(AV_W / 2, wd.px || w / 2));
    wd.tx = wd.px;
  }, [dims]);

  // the frame loop: input → rules → drawing; stopped on unmount
  useEffect(() => {
    const K = kinds(), th = things();
    const sprites = Object.fromEntries((Object.keys(K) as Kind[]).map((k) => [k, paint(K[k].grid)])) as Record<Kind, HTMLCanvasElement>;
    const bee1 = paint(th.bugB[1]), cloud = paint(th.cloud), spark = paint(SPARKLE);
    const still = reduced();
    let raf = 0, last = performance.now(), clock = 0;

    const draw = (wd: World) => {
      const cv = canvas.current, g = cv?.getContext('2d');
      if (!cv || !g || !wd.w) return;
      const dpr = cv.width / wd.w;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.imageSmoothingEnabled = false;
      // clouds drift slowly across the sky
      [[0.1, 0.12, 9], [0.55, 0.3, 6], [0.85, 0.06, 12]].forEach(([fx, fy, v], i) => {
        const span = wd.w + 96, x = still ? fx * wd.w : (((fx * span + clock * v) % span) + span) % span - 72;
        g.drawImage(cloud, Math.round(x), Math.round(fy * (wd.groundY - 120) + 40), 16 * (i === 1 ? 3 : 4), 7 * (i === 1 ? 3 : 4));
      });
      for (const it of wd.items) {
        const { w, h } = size(it.kind);
        const img = it.kind === 'bee' && Math.floor(clock * 10) % 2 ? bee1 : sprites[it.kind];
        const x = Math.round(it.x - w / 2), y = Math.round(it.y - h / 2);
        if (kinds()[it.kind].bug) { // a flashing red ring, so a bug never looks like a treat
          g.strokeStyle = Math.floor(clock * 6) % 2 ? '#E0495E' : '#FF8FA0';
          g.lineWidth = 3;
          g.beginPath(); g.arc(it.x, it.y, Math.max(w, h) / 2 + 6, 0, Math.PI * 2); g.stroke();
          g.fillStyle = 'rgba(224, 73, 94, .18)';
          g.beginPath(); g.arc(it.x, it.y, Math.max(w, h) / 2 + 6, 0, Math.PI * 2); g.fill();
        }
        g.drawImage(img, x, y, w, h);
        if (it.kind === 'gold' && Math.floor(clock * 4 + it.phase) % 2) g.drawImage(spark, x + w - 3, y - 6, 9, 9);
      }
      for (const f of wd.fx) {
        const a = 1 - f.life / f.max;
        g.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
        if (f.text) {
          g.font = '700 20px "Pixelify Sans", sans-serif';
          g.textAlign = 'center';
          g.fillStyle = INK;
          for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2], [-2, 2], [2, 2]]) g.fillText(f.text, Math.round(f.x + dx), Math.round(f.y + dy));
          g.fillStyle = f.colour;
          g.fillText(f.text, Math.round(f.x), Math.round(f.y));
        } else if (f.sparkle) {
          g.drawImage(spark, Math.round(f.x - 4), Math.round(f.y - 4), 9, 9);
        } else {
          g.fillStyle = f.colour;
          g.fillRect(Math.round(f.x / 3) * 3, Math.round(f.y / 3) * 3, 6, 6);
        }
        g.globalAlpha = 1;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const wd = world.current, ph = phaseRef.current;
      // where you're heading: dragged directly, or walking while a side or an arrow key is held
      if (ph === 'play' || ph === 'count') {
        let dir = 0;
        keys.current.forEach((k) => { dir += k; });
        const h = hold.current;
        if (h && !h.moved) { dir += h.dir; h.held += SPEED * dt; }
        wd.tx += Math.sign(dir) * SPEED * dt;
      }
      wd.tx = Math.min(wd.w - AV_W / 2 + 6, Math.max(AV_W / 2 - 6, wd.tx));
      const before = wd.px;
      wd.px += (wd.tx - wd.px) * (1 - Math.exp(-dt * 16)); // eased, so it glides rather than snaps

      if (ph === 'play') {
        const evs = step(wd, dt);
        if (evs.length) react(evs, wd);
      } else if (ph === 'start' || ph === 'over') {
        if (!still) drift(wd, dt);
      }
      draw(wd);

      const av = avatar.current, bs = basket.current;
      if (av && bs) {
        const walking = Math.abs(wd.px - before) > 0.6 && ph !== 'paused';
        const bob = walking && Math.floor(clock * 8) % 2 ? -2 : 0;
        const { avTop } = geometry(wd.h), x = Math.round(wd.px - AV_W / 2);
        av.style.transform = `translate(${x}px, ${avTop}px)`;
        (av.lastElementChild as HTMLElement).style.transform = `translateY(${bob}px)`; // the avatar bobs; its shadow stays
        bs.style.transform = `translate(${x + (AV_W - BASKET_W) / 2}px, ${avTop + BASKET_TOP + bob}px)`;
        av.style.opacity = bs.style.opacity = wd.hurt > 0 && Math.floor(wd.hurt * 10) % 2 ? '0.35' : '1';
      }
      raf = requestAnimationFrame(tick);
    };

    const react = (evs: Event[], wd: World) => {
      for (const ev of evs) {
        if (ev.e === 'catch') play(ev.kind === 'gold' ? 'gift' : kinds()[ev.kind].pts > 1 ? 'coins' : 'step');
        else if (ev.e === 'bug') play('bump');
        else if (ev.e === 'combo') { play('wrap'); setCombo((c) => c + 1); }
        else if (ev.e === 'over') onOver.current();
      }
      setHud({ score: wd.score, lives: wd.lives, mult: wd.mult });
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // the round ends: keep the scores (this week and all time), then show the end panel once the last hit has landed
  onOver.current = () => {
    const score = world.current.score;
    world.current.hurt = 0;
    const week = submitScore(GAME_ID, thisWeek(), score) && score > 0;
    const all = submitScore(GAME_ID, 'all', score) && score > 0;
    setResult({ score, week, all });
    go('over');
    setTimeout(() => play(all ? 'win' : week ? 'unlock' : 'harvest'), 500);
  };

  // 3-2-1, then play (also after a pause, so you're ready again)
  useEffect(() => {
    if (phase !== 'count') return;
    let n = 3;
    setCount(n);
    play('tap');
    const id = setInterval(() => {
      n -= 1;
      setCount(n);
      if (n > 0) play('tap');
      else { play('plant'); clearInterval(id); setTimeout(() => { if (phaseRef.current === 'count') go('play'); }, 350); }
    }, 650);
    return () => clearInterval(id);
  }, [phase]);

  // pause when the app is hidden; arrow keys on a computer
  useEffect(() => {
    const vis = () => { if (document.hidden && (phaseRef.current === 'play' || phaseRef.current === 'count')) go('paused'); };
    const dirOf = (e: KeyboardEvent) => (e.key === 'ArrowLeft' || e.key === 'a' ? -1 : e.key === 'ArrowRight' || e.key === 'd' ? 1 : 0);
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phaseRef.current === 'play') { go('paused'); return; }
      const d = dirOf(e);
      if (d && (phaseRef.current === 'play' || phaseRef.current === 'count')) { keys.current.add(d); e.preventDefault(); }
    };
    const up = (e: KeyboardEvent) => { const d = dirOf(e); if (d) keys.current.delete(d); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const start = () => {
    const { w, h } = dims, gm = geometry(h);
    world.current = newWorld(w, h, gm.catchY, gm.groundY, BASKET_W / 2 + 4);
    setHud({ score: 0, lives: LIVES, mult: 1 });
    setResult(null);
    keys.current.clear();
    go('count');
  };

  // touch: drag anywhere to slide by the same amount; hold (or tap) the left or right half to step that way
  const live = () => phaseRef.current === 'play' || phaseRef.current === 'count';
  /** The pointer's x in play-area px (the app's layer is scaled to the phone, so screen px differ). */
  const xOf = (e: PointerEvent) => { const el = area.current!, r = el.getBoundingClientRect(); return ((e.clientX - r.left) * el.clientWidth) / (r.width || 1); };
  const onDown = (e: PointerEvent) => {
    if (!live() || hold.current) return;
    const el = area.current!, x = xOf(e);
    el.setPointerCapture(e.pointerId);
    hold.current = { id: e.pointerId, x0: x, last: x, dir: x < el.clientWidth / 2 ? -1 : 1, moved: false, held: 0 };
  };
  const onMove = (e: PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    const x = xOf(e);
    if (!h.moved && Math.abs(x - h.x0) > 8) { h.moved = true; h.last = h.x0; }
    if (h.moved) { world.current.tx += x - h.last; h.last = x; }
  };
  const onUp = (e: PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    if (!h.moved && live()) world.current.tx += h.dir * Math.max(0, 40 - h.held); // a quick tap still takes a step
    hold.current = null;
  };

  const week = myBest(GAME_ID, thisWeek()), ever = myBest(GAME_ID, 'all');
  const playing = phase === 'play' || phase === 'paused' || phase === 'count';
  return (
    <Shell>
      <style>{CSS}</style>
      <Header title="Sky Catch" sub={`Best this week: ${week ?? 0}`} onBack={onExit} backLabel="Back to Games"
        right={playing ? (
          <button type="button" class="px-icon-btn" aria-label={phase === 'paused' ? 'Carry on' : 'Pause'} disabled={phase === 'count'} onClick={() => go(phase === 'paused' ? 'count' : 'paused')} style={{ width: '44px', height: '44px' }}>
            <PixelIcon grid={PAUSE} colours={{ X: INK }} px={3} />
          </button>
        ) : (
          <button type="button" class="px-icon-btn" aria-label="Leaderboard" onClick={() => go('board')} style={{ width: '44px', height: '44px', background: '#FFE6A1' }}>
            <PixelIcon grid={G.trophy} colours={{ X: INK, Y: '#FFD86A', C: 'var(--cream)' }} px={4} />
          </button>
        )} />
      <div ref={area} class="pt-area" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        style={{ position: 'relative', flex: '1 1 auto', minHeight: 0, margin: '6px 12px 0', overflow: 'hidden', touchAction: 'none', userSelect: 'none', boxShadow: 'var(--ring-4)', background: '#BFE3F5' }}>
        <canvas ref={back} aria-hidden="true" style={CANVAS} />
        <span ref={avatar} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: `${AV_W}px`, height: `${AV_H}px`, willChange: 'transform', transform: 'translate(-200px, 0)' }}>
          <span style={{ position: 'absolute', left: '14px', top: `${AV_H - 4}px`, width: '40px', height: '6px', background: 'rgba(90,58,87,.22)' }} />
          <span style={{ position: 'absolute', inset: 0, display: 'flex' }}>{profile && <Avatar look={profile.look} width={AV_W} height={AV_H} alive />}</span>
        </span>
        <canvas ref={canvas} aria-hidden="true" style={CANVAS} />
        <span ref={basket} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, display: 'flex', willChange: 'transform', transform: 'translate(-200px, 0)' }}>
          <PixelIcon grid={things().basket} colours={colours(things().basket)} px={2} />
        </span>

        {(playing || phase === 'over') && (
          <div style={{ position: 'absolute', left: '10px', right: '10px', top: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', pointerEvents: 'none' }}>
            <span role="img" aria-label={`${hud.lives} of ${LIVES} hearts left`} style={{ display: 'flex', gap: '6px', padding: '6px 8px', background: 'rgba(255,251,246,.85)', boxShadow: 'var(--ring-2)' }}>
              {Array.from({ length: LIVES }, (_, i) => <span key={`${i}-${hud.lives}`} class={i === hud.lives ? 'pt-lost' : undefined}><PixelIcon grid={i < hud.lives ? things().life : things().lifeEmpty} colours={colours(i < hud.lives ? things().life : things().lifeEmpty)} px={3} /></span>)}
            </span>
            {hud.mult > 1 && <b key={combo} class="pt-pop" style={{ marginTop: '4px', padding: '2px 8px 4px', fontSize: '18px', lineHeight: '22px', background: '#FFD86A', boxShadow: 'var(--ring-2)' }}>×{hud.mult}</b>}
            <span aria-live="polite" style={{ minWidth: '64px', padding: '2px 10px 4px', textAlign: 'right', fontSize: '26px', lineHeight: '30px', fontWeight: 700, background: 'rgba(255,251,246,.85)', boxShadow: 'var(--ring-2)' }}>{hud.score}</span>
          </div>
        )}
        {phase === 'play' && combo > 0 && hud.mult > 1 && (
          <span key={`c${combo}`} class="on-scene-title pt-combo" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: '34%', textAlign: 'center', fontSize: '34px', lineHeight: '38px', fontWeight: 700, pointerEvents: 'none' }}>Combo ×{hud.mult}!</span>
        )}
        {phase === 'count' && (
          <span key={count} class="on-scene-title pt-pop" role="status" style={{ position: 'absolute', left: 0, right: 0, top: '30%', textAlign: 'center', fontSize: '72px', lineHeight: '80px', fontWeight: 700, pointerEvents: 'none' }}>{count > 0 ? count : 'Go!'}</span>
        )}

        {phase === 'start' && (
          <Panel>
            <h2 style={{ margin: 0, fontSize: '24px', lineHeight: '28px', textAlign: 'center' }}>Catch what falls!</h2>
            <div role="radiogroup" aria-label="Scene" style={{ display: 'flex', gap: '8px' }}>
              {(['meadow', 'space'] as Scene[]).map((sc) => (
                <button key={sc} type="button" role="radio" aria-checked={scene === sc} onClick={() => { setScene(sc); setSceneState(sc); play('tap'); }}
                  style={{ flex: '1 1 0', height: '40px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: INK, cursor: 'pointer', background: scene === sc ? 'var(--pink-light)' : 'var(--cream-2)', boxShadow: scene === sc ? 'var(--ring-2), 0 3px 0 0 var(--ink)' : 'var(--ring-2)' }}>
                  {sc === 'meadow' ? 'Meadow' : 'Space'}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', alignItems: 'center', columnGap: '12px', rowGap: '8px', fontSize: '15px', lineHeight: '19px', fontWeight: 700 }}>
              <Icons grids={[things().petal, things().blossom]} /><span>{space ? 'Comets and star bits · 1' : 'Petals and flowers · 1'}</span>
              <Icons grids={[things().fruitA]} /><span>{space ? 'Gems and bolts · 2' : 'Fruit · 2'}</span>
              <Icons grids={[things().gold]} /><span>{space ? 'Gold star · 5' : 'Golden heart · 5'}</span>
              <Icons grids={[things().bugA, things().bugB[0]]} /><span>{space ? 'Asteroids and UFOs (red ring) cost a life' : 'Bugs (red ring) cost a heart'}</span>
            </div>
            <span style={NOTE}>Drag to slide, or tap a side. Catch lots in a row for ×2 and ×3.</span>
            <Bests week={week} ever={ever} />
            <button type="button" class="px-btn pink" onClick={start} style={{ height: '52px', fontSize: '22px' }}>Play</button>
            <button type="button" class="px-btn" onClick={() => go('board')} style={{ height: '44px', fontSize: '17px' }}>Leaderboard</button>
          </Panel>
        )}
        {phase === 'paused' && (
          <Panel>
            <h2 style={{ margin: 0, fontSize: '26px', lineHeight: '30px', textAlign: 'center' }}>Paused</h2>
            <span style={{ ...NOTE, textAlign: 'center' }}>Score {hud.score} · {hud.lives} heart{hud.lives === 1 ? '' : 's'} left</span>
            <button type="button" class="px-btn pink" onClick={() => go('count')} style={{ height: '52px', fontSize: '22px' }}>Carry on</button>
            <button type="button" class="px-btn" onClick={() => { world.current.items = []; go('start'); }} style={{ height: '44px', fontSize: '17px' }}>Stop this round</button>
          </Panel>
        )}
        {phase === 'over' && result && (
          <Panel delay={0.5}>
            <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px', textAlign: 'center' }}>Out of hearts!</h2>
            <span style={{ textAlign: 'center', fontSize: '56px', lineHeight: '60px', fontWeight: 700 }}>{result.score}</span>
            {(result.all || result.week) && (
              <span class="pt-pop" style={{ alignSelf: 'center', padding: '4px 12px 6px', fontSize: '18px', lineHeight: '22px', fontWeight: 700, background: '#FFD86A', boxShadow: 'var(--ring-2)' }}>
                {result.all ? 'New best!' : 'New best this week!'}
              </span>
            )}
            <Bests week={myBest(GAME_ID, thisWeek())} ever={myBest(GAME_ID, 'all')} />
            <button type="button" class="px-btn pink" onClick={start} style={{ height: '52px', fontSize: '22px' }}>Play again</button>
            <button type="button" class="px-btn" onClick={() => go('board')} style={{ height: '44px', fontSize: '17px' }}>Leaderboard</button>
          </Panel>
        )}
      </div>
      {/* the leaderboard covers the game rather than replacing it, so the canvases keep their size and drawing */}
      {phase === 'board' && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box', background: 'var(--bg)' }}>
          <Board onBack={() => go(result ? 'over' : 'start')} />
        </div>
      )}
    </Shell>
  );
}

const CANVAS = { position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated' } as const;
const NOTE = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const CSS = `
.pt-pop { animation: pt-pop .3s steps(4) both; }
@keyframes pt-pop { from { transform: scale(.4); opacity: 0; } 60% { transform: scale(1.15); opacity: 1; } to { transform: none; } }
.pt-combo { animation: pt-combo 1.1s steps(8) both; }
@keyframes pt-combo { 0% { transform: scale(.5); opacity: 0; } 20% { transform: scale(1.1); opacity: 1; } 70% { transform: translateY(-8px); opacity: 1; } 100% { transform: translateY(-24px); opacity: 0; } }
.pt-lost { animation: pt-lost .5s steps(5) both; }
@keyframes pt-lost { 0%, 40% { transform: scale(1.4); } 20%, 60% { transform: translateY(-4px); } 100% { transform: none; } }
@media (prefers-reduced-motion: reduce) { .pt-pop, .pt-combo, .pt-lost { animation: none; } }
`;

/** The screen scaffolding shared by the game and its leaderboard. */
const Shell = ({ children }: { children: preact.ComponentChildren }) => (
  <div class="screen" style={{ background: 'var(--bg)' }}>
    <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
      {children}
    </div>
  </div>
);

/** A cream card centred over the play area (it keeps its own taps away from the movement controls). */
const Panel = ({ children, delay = 0 }: { children: preact.ComponentChildren; delay?: number }) => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 24px 80px' }}>
    <div class="lk-pop-in" style={{ width: '100%', maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '14px', padding: '18px 18px 22px', boxSizing: 'border-box', background: 'var(--cream)', boxShadow: 'var(--ring-4), var(--block-8)', animationDelay: `${delay}s` }}>
      {children}
    </div>
  </div>
);

const Icons = ({ grids }: { grids: string[][] }) => (
  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', width: '50px' }}>{grids.map((g, i) => <PixelIcon key={i} grid={g} colours={colours(g)} px={2} />)}</span>
);

const Bests = ({ week, ever }: { week?: number; ever?: number }) => (
  <div style={{ display: 'flex', gap: '8px' }}>
    {([['This week', week], ['All time', ever]] as const).map(([label, v]) => (
      <span key={label} style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 4px 8px', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}>
        <span style={NOTE}>{label}</span>
        <b style={{ fontSize: '22px', lineHeight: '26px' }}>{v ?? '–'}</b>
      </span>
    ))}
  </div>
);
