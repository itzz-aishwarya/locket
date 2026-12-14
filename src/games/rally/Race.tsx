// The race screen: the road on a canvas (195 art px wide, shown at 2× under everything), the HUD of the mockups on top
// (place, lap, time, the item slot, a progress bar with everyone's faces) and the controls at the bottom (◀ ▶ DRIFT ITEM;
// arrow keys, Space to drift and X to use an item on a computer). 3-2-1-GO!, three laps, the finish, then the podium.
// Solo races pause when the app is hidden; a live race carries on (the others are still driving).
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { BG, type Bot, CREAM, INK, type Item, ITEM_ICON, itemName, type KartId, LAPS, ordinal, PINK, PINKL, fmtTime, type TrackId } from './data';
import type { Result, Room, RoomApi } from './live';
import { type DrawKart, type DrawState, makeRenderer, raceView, type Renderer } from './render';
import { Results, type Row } from './Results';
import { addPeel, type Input, lapOf, newRacer, newWorld, removePeel, standings, step, vmaxOf, type World } from './sim';
import { drawSprite, type ItemArt, kartArt, type KartArt, loadItems, loadKartSheet, loadTrack, prewarm, type TrackArt } from './sprites';
import { submitScore } from '../scores';
import { curveAt } from './track';
import { Face, G, Icon, ItemIcon } from './ui';
import { ReactionBar, ReactionBubble, useReaction } from '../../ui/Reactions';

export type Entrant = { id: string; name: string; kart: KartId; look: Look; bot: Bot | null; local: boolean };
export type RaceSetup = { track: TrackId; seed: number; entrants: Entrant[]; meId: string; startAt: number };
type Live = { api: RoomApi; room: Room; host: boolean };
type Phase = 'load' | 'race' | 'paused' | 'results' | 'error';
type Hud = { place: number; lap: number; item: Item | null; finished: boolean };

const SEND_MS = 125, BAR = 284;
export const scoreIds = (t: TrackId) => ({ race: `rally_${t}`, lap: `rally_${t}_lap` });

export function Race({ setup, live, onExit, onAgain }: { setup: RaceSetup; live: Live | null; onExit: () => void; onAgain: () => void }) {
  const [phase, setPhaseS] = useState<Phase>('load');
  const phaseRef = useRef<Phase>('load');
  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseS(p); };
  const [hud, setHud] = useState<Hud>({ place: setup.entrants.length, lap: 1, item: null, finished: false });
  const [banner, setBanner] = useState<{ text: string; n: number } | null>(null);
  const [results, setResults] = useState<{ rows: Row[]; best: { ms: number; lap: number } | null; newBest: boolean; note?: string } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const timeEl = useRef<HTMLSpanElement>(null);
  const faceEls = useRef<(HTMLSpanElement | null)[]>([]);
  const fillEl = useRef<HTMLSpanElement>(null);
  const input = useRef({ left: false, right: false, drift: false, item: false, brake: false, keyL: false, keyR: false, keyD: false, tilt: 0 });
  const tilt = useTilt(input);
  const liveRef = useRef(live);
  liveRef.current = live;
  const startAt = useRef(setup.startAt);
  const assets = useRef<{ art: TrackArt; items: ItemArt; karts: Map<string, KartArt> } | null>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });

  const meIdx = setup.entrants.findIndex((e) => e.id === setup.meId);
  const world = useRef<World>(null as unknown as World);
  if (!world.current) {
    world.current = newWorld(setup.track, setup.entrants.map((e, i) => newRacer(e.id, e.name, e.kart, e.look, i, e.bot, e.local, setup.seed + i)), setup.seed, live ? null : setup.meId);
  }
  const say = (text: string) => setBanner((b) => ({ text, n: (b?.n ?? 0) + 1 }));

  // the art: sky, props, items and every racer's kart with their own driver
  useEffect(() => {
    let alive = true;
    Promise.all([loadTrack(setup.track), loadItems(setup.track), loadKartSheet()]).then(([art, items, sheet]) => {
      if (!alive) return;
      const karts = new Map(setup.entrants.map((e) => [e.id, kartArt(sheet, e.kart, e.look)]));
      for (const p of Object.values(art.props)) prewarm(p, 2);
      for (const k of ['box_0', 'box_1', 'bow_on_road'] as const) prewarm(items[k], 2);
      assets.current = { art, items, karts };
      setPhase('race');
    }, () => { if (alive) setPhase('error'); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const el = area.current!;
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the frame loop
  const renderer = useRef<Renderer | null>(null);
  useEffect(() => {
    if (!dims.w || !dims.h || !assets.current) return;
    const W = Math.round(dims.w / 2), H = Math.round(dims.h / 2), c = cv.current!;
    c.width = W; c.height = H;
    renderer.current = makeRenderer(world.current.track, assets.current.art, assets.current.items, raceView(W, H));
  }, [dims, phase === 'load']);

  useEffect(() => {
    if (phase === 'load' || phase === 'error') return;
    const w = world.current, A = assets.current!;
    const me = w.racers[meIdx];
    const L = w.track.length;
    const kartsDraw: DrawKart[] = w.racers.map((r) => ({ d: 0, x: 0, frame: 0, art: A.karts.get(r.id)!, shield: false, boost: false, spin: false, charge: 0 }));
    const others: DrawKart[] = [];
    const st: DrawState = { camD: 0, camX: 0, skyX: 0, t: 0, karts: others, me: kartsDraw[meIdx], peels: w.peels, boxes: w.boxes, time: 0, speedLines: false };
    const inp: Input = { steer: 0, drift: false, item: false, brake: false };
    let raf = 0, last = performance.now(), skyX = 0, steer = 0, sent = 0, lastCount = -1, myFinishAt = 0, decided = false;
    let hudState = { ...hud };
    const dev = import.meta.env.DEV ? { world: w, input: input.current, drawMs: 0 } : null; // for the screenshot tests
    if (dev) (window as unknown as { __rally: unknown }).__rally = dev;
    const unsub = liveRef.current?.api.onEvent((e) => { if (e.t === 'peel') addPeel(w, e.peel); else removePeel(w, e.key); });

    const finishRace = (rows: Row[], note?: string) => {
      if (decided) return;
      decided = true;
      const laps = me.laps, best = laps.length ? Math.min(...laps) : null;
      let newBest = false;
      if (me.finishMs !== null) {
        const ids = scoreIds(setup.track);
        const a = submitScore(ids.race, 'all', Math.round(me.finishMs), true);
        const b = best !== null && submitScore(ids.lap, 'all', Math.round(best), true);
        newBest = a || !!b;
      }
      setResults({ rows, best: best !== null ? { ms: best, lap: laps.indexOf(best) + 1 } : null, newBest, note });
      setPhase('results');
      if (newBest) setTimeout(() => play('unlock'), 900);
    };
    const rowsNow = (estimate: boolean): Row[] => {
      const s = standings(w);
      return s.map((r) => {
        let ms = r.finishMs;
        if (ms === null && estimate && !r.left) ms = w.time + ((LAPS * L - r.d) / (vmaxOf(r.kart) * 0.85)) * 1000;
        return { id: r.id, name: r.name, look: r.look, kart: r.kart, ms: ms === null ? null : Math.round(ms), me: r.id === setup.meId, left: !!r.left };
      }).sort((a, b) => (a.ms ?? Infinity) - (b.ms ?? Infinity));
    };
    const fromResults = (list: Result[]): Row[] => list.map((x) => {
      const r = w.racers.find((q) => q.id === x.id);
      return { id: x.id, name: r?.name ?? 'Friend', look: r?.look, kart: r?.kart ?? 'strawberry', ms: x.ms, me: x.id === setup.meId, left: !!r?.left };
    });

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ph = phaseRef.current;
      if (ph === 'paused' || ph === 'results') return;
      const lv = liveRef.current;
      st.t += dt;
      const clock = Date.now() - startAt.current;

      // others' karts, from the network: glide toward where they should be by now
      if (lv) {
        const nowMs = Date.now();
        for (const r of w.racers) {
          if (r.local) continue;
          const s = lv.api.snaps.get(r.id);
          if (s) {
            if (s.fx & 8) { r.left = true; continue; }
            const ahead = Math.min(1, (nowMs - s.at) / 1000);
            const d = s.d + s.v * ahead;
            const k = Math.min(1, dt * 10);
            r.d = Math.abs(d - r.d) > 1500 ? d : r.d + (d - r.d) * k;
            r.x += (s.x - r.x) * k; r.v = s.v; r.frame = s.f as 0;
            r.shieldT = s.fx & 1 ? 1 : 0; r.boostT = s.fx & 2 ? 1 : 0; r.spinT = s.fx & 4 ? 1 : 0;
          }
          const fin = lv.room.finishes[r.id];
          if (fin !== undefined) r.finishMs = fin;
        }
      }

      // drive
      if (clock >= 0) {
        const I = input.current;
        const pressed = (I.right || I.keyR ? 1 : 0) - (I.left || I.keyL ? 1 : 0);
        const target = pressed || I.tilt; // buttons win; otherwise the phone's tilt steers
        steer += (target - steer) * Math.min(1, dt * 14);
        if (Math.abs(steer) < 0.02 && target === 0) steer = 0;
        inp.steer = steer; inp.drift = I.drift || I.keyD; inp.item = I.item; inp.brake = I.brake;
        I.item = false;
        w.time = clock - dt * 1000;
        step(w, dt, setup.meId, me.finishMs === null ? inp : null);
        for (const ev of w.events) {
          const mine = ev.id === setup.meId;
          if (ev.e === 'peel' && lv) lv.api.peel(ev.peel);
          else if (ev.e === 'peelHit' && lv) lv.api.hit(ev.key);
          else if (ev.e === 'finish' && lv) { const r = w.racers.find((q) => q.id === ev.id); if (r?.finishMs != null) lv.api.finish(ev.id, Math.round(r.finishMs)); }
          if (!mine) continue;
          if (ev.e === 'pickup') { play('coins'); const it = w.racers.find((q) => q.id === setup.meId)?.item; if (it && ev.id === setup.meId) say(`${itemName(setup.track, it)}! Press ITEM`); }
          else if (ev.e === 'boost') play('gift');
          else if (ev.e === 'shield') play('water');
          else if (ev.e === 'driftBoost') play('wrap');
          else if (ev.e === 'bump' || ev.e === 'spin') play('bump');
          else if (ev.e === 'pop') play('shoo');
          else if (ev.e === 'lap') { play('harvest'); say(me.laps.length === LAPS - 1 ? 'Final lap!' : `Lap ${me.laps.length + 1}`); }
          else if (ev.e === 'finish') { play('win'); myFinishAt = Date.now(); say('FINISH!'); }
        }
        w.events.length = 0;
        if (lv && Date.now() - sent >= SEND_MS) {
          sent = Date.now();
          const k: [string, number, number, number, number, number][] = [];
          for (const r of w.racers) if (r.local && !r.left) k.push([r.id, Math.round(r.d), Math.round(r.x), Math.round(r.v), r.frame, (r.shieldT > 0 ? 1 : 0) | (r.boostT > 0 ? 2 : 0) | (r.spinT > 0 ? 4 : 0)]);
          lv.api.sendState(k);
        }
      }

      // the countdown: 3, 2, 1, GO!
      const rem = -clock, count = rem > 2333 ? 3 : rem > 1167 ? 2 : rem > 0 ? 1 : rem > -900 ? 0 : -1;
      if (count !== lastCount) { if (count >= 0) play('step'); lastCount = count; }

      // draw
      const R = renderer.current, g = cv.current?.getContext('2d');
      if (R && g) {
        others.length = 0;
        w.racers.forEach((r, i) => {
          const k = kartsDraw[i];
          k.d = r.d; k.x = r.x; k.frame = r.frame; k.shield = r.shieldT > 0; k.boost = r.boostT > 0; k.spin = r.spinT > 0; k.charge = r.drift ? r.charge : 0;
          if (i !== meIdx && !r.left) others.push(k);
        });
        skyX += curveAt(w.track, me.d) * me.v * dt * 0.03;
        st.camD = me.d; st.camX = me.x; st.skyX = skyX; st.time = w.time; st.speedLines = me.boostT > 0;
        const t0 = performance.now();
        R.draw(g, st);
        if (dev) dev.drawMs = dev.drawMs * 0.95 + (performance.now() - t0) * 0.05;
        if (count >= 0) {
          const im = A.items[count === 3 ? 'count_3' : count === 2 ? 'count_2' : count === 1 ? 'count_1' : 'count_go'];
          const f = count > 0 ? (rem % 1167) / 1167 : 1 - Math.min(1, -rem / 250);
          const s = 1 + Math.max(0, f - 0.82) * 3;
          drawSprite(g, im, R.view.W / 2, R.view.HY + 70, s);
        }
      }

      // the HUD
      const order = standings(w), place = order.indexOf(me) + 1, lap = me.finishMs !== null ? LAPS : lapOf(me, L);
      if (timeEl.current) timeEl.current.textContent = fmtTime(me.finishMs ?? Math.max(0, clock));
      const total = LAPS * L;
      w.racers.forEach((r, i) => {
        const el = faceEls.current[i];
        if (el) { el.style.transform = `translateX(${Math.round(Math.max(0, Math.min(1, r.d / total)) * BAR) - 11}px)`; el.style.opacity = r.left ? '0' : '1'; }
      });
      if (fillEl.current) fillEl.current.style.width = `${Math.round(Math.max(0, Math.min(1, me.d / total)) * BAR)}px`;
      if (place !== hudState.place || lap !== hudState.lap || me.item !== hudState.item || (me.finishMs !== null) !== hudState.finished) {
        hudState = { place, lap, item: me.item, finished: me.finishMs !== null };
        setHud(hudState);
      }

      // after the finish: wait for the others (or the host's word), then the podium
      if (me.finishMs !== null && !decided) {
        const waited = Date.now() - myFinishAt;
        if (!lv) {
          if (w.racers.every((r) => r.finishMs !== null) || waited > 9000) finishRace(rowsNow(true));
        } else if (lv.room.results) finishRace(fromResults(lv.room.results));
        else if (((lv.host || !lv.room.hostHere) && (w.racers.every((r) => r.finishMs !== null || r.left) || waited > 30000)) || waited > 60000) {
          const rows = rowsNow(false);
          if (lv.host) lv.api.results(rows.map((r) => ({ id: r.id, ms: r.ms, d: Math.round(w.racers.find((q) => q.id === r.id)?.d ?? 0) })));
          finishRace(rows, lv.host ? undefined : lv.room.hostHere ? "The host hasn't finished yet, so these are your own results." : 'The host left, so these are your own results.');
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); unsub?.(); };
  }, [phase === 'load' || phase === 'error']);

  // pause when hidden (solo), keys on a computer
  const pausedAt = useRef(0);
  const pause = () => { if (phaseRef.current === 'race' && !liveRef.current) { pausedAt.current = Date.now(); setPhase('paused'); } };
  const resume = () => { if (phaseRef.current !== 'paused') return; startAt.current += Date.now() - pausedAt.current; setPhase('race'); };
  useEffect(() => {
    const vis = () => { if (document.hidden) pause(); };
    const key = (e: KeyboardEvent, down: boolean) => {
      const I = input.current, k = e.key;
      if (k === 'ArrowLeft' || k === 'a') I.keyL = down;
      else if (k === 'ArrowRight' || k === 'd') I.keyR = down;
      else if (k === ' ' || k === 'Shift' || k === 'z') I.keyD = down;
      else if (k === 'ArrowDown' || k === 's') I.brake = down;
      else if ((k === 'x' || k === 'Enter' || k === 'ArrowUp') && down && !e.repeat) I.item = true;
      else if (k === 'Escape' && down) { if (phaseRef.current === 'paused') resume(); else if (!liveRef.current) pause(); else setConfirmLeave(true); }
      else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => key(e, true), up = (e: KeyboardEvent) => key(e, false);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const n = setup.entrants.length;
  const ready = phase !== 'load' && phase !== 'error';
  return (
    <div ref={area} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: BG, touchAction: 'none', userSelect: 'none' }}>
      <style>{CSS}</style>
      <canvas ref={cv} aria-label={`Race on the track, you are ${hud.place}${ordinal(hud.place)} of ${n}, lap ${hud.lap} of ${LAPS}`} role="img"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }} />
      {!ready && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 700 }}>
        {phase === 'error' ? <span style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>Couldn't load the race.<button type="button" class="px-btn pink" onClick={onExit} style={{ height: '48px', padding: '0 24px', fontSize: '18px' }}>Back</button></span> : 'Warming up the engines…'}
      </div>}

      {ready && phase !== 'results' && (
        <>
          {/* top: place, lap, time, item */}
          <div style={{ position: 'absolute', left: '16px', top: '50px', display: 'flex', gap: '16px', pointerEvents: 'none' }}>
            <div role="status" aria-label={`${hud.place}${ordinal(hud.place)} of ${n}`} style={{ ...panel(true), width: '92px', height: '44px', display: 'flex', alignItems: 'flex-start', padding: '2px 0 0 10px', boxSizing: 'border-box' }}>
              <b style={{ fontSize: '38px', lineHeight: '40px' }}>{hud.place}</b>
              <span style={{ display: 'flex', flexDirection: 'column', marginLeft: '2px' }}><b style={{ fontSize: '17px', lineHeight: '18px' }}>{ordinal(hud.place)}</b><b style={{ fontSize: '17px', lineHeight: '20px' }}>/{n}</b></span>
            </div>
            <div style={{ ...panel(false), width: '76px', height: '44px', ...centreCol }}><span style={hudLabel}>LAP</span><b style={hudValue}>{hud.lap}/{LAPS}</b></div>
            <div style={{ ...panel(false), width: '82px', height: '44px', ...centreCol }}><span style={hudLabel}>TIME</span><b style={hudValue} ref={timeEl}>0:00.0</b></div>
          </div>
          <div aria-label={hud.item ? `Item: ${itemName(setup.track, hud.item)}` : 'No item'} role="status" style={{ ...panel(false), position: 'absolute', right: '16px', top: '46px', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
            <span style={{ width: '48px', height: '48px', background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{hud.item && <span key={hud.item} class="rl-pop"><ItemIcon name={ITEM_ICON[hud.item]} /></span>}</span>
          </div>
          {/* progress to the finish, with everyone's faces */}
          <div style={{ position: 'absolute', left: '16px', top: '120px', display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
            <button type="button" class="px-icon-btn" aria-label={live ? 'Leave the race' : 'Pause'} onClick={() => (live ? setConfirmLeave(true) : pause())} style={{ width: '28px', height: '28px', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)' }}>
              <Icon g={G.pause} px={2} />
            </button>
            <div style={{ position: 'relative', width: `${BAR}px`, height: '10px', background: CREAM, boxShadow: 'var(--ring-2)', marginBottom: '2px' }}>
              <span ref={fillEl} style={{ position: 'absolute', left: 0, top: 0, height: '10px', width: 0, background: PINK, boxShadow: `inset 0 2px 0 0 ${PINKL}` }} />
              {setup.entrants.map((e, i) => (
                <span key={e.id} ref={(el) => { faceEls.current[i] = el; }} style={{ position: 'absolute', left: 0, top: e.id === setup.meId ? '-32px' : '-30px', zIndex: e.id === setup.meId ? 2 : 1, willChange: 'transform' }}>
                  {live && <RaceReaction react={live.room.react} id={e.id} />}
                  <Face look={e.look} size={22} bg={e.id === setup.meId ? PINK : PINKL} />
                  {e.id === setup.meId && <span style={{ position: 'absolute', left: '6px', top: '24px' }}><Icon g={G.marker} px={2} /></span>}
                </span>
              ))}
              <span style={{ position: 'absolute', right: '-30px', top: '-8px' }}><Icon g={G.flag} px={3} c={{ X: INK, C: CREAM, P: 'var(--pink-dark)' }} /></span>
            </div>
          </div>

          {banner && <div key={banner.n} class="rl-banner on-scene-title" role="status" style={{ position: 'absolute', left: 0, right: 0, top: '30%', textAlign: 'center', fontSize: '40px', lineHeight: '44px', fontWeight: 700, pointerEvents: 'none' }}>{banner.text}</div>}
          {hud.finished && <div role="status" style={{ position: 'absolute', left: '50%', top: '42%', transform: 'translateX(-50%)', padding: '6px 14px 8px', background: CREAM, boxShadow: 'var(--ring-4), var(--block-8)', fontSize: '16px', fontWeight: 700, whiteSpace: 'nowrap' }}>{live ? 'Waiting for the others…' : 'Nice driving!'}</div>}

          <Controls input={input} />
          {tilt.state !== 'off' && <button type="button" class="px-btn" onClick={tilt.toggle} aria-pressed={tilt.state === 'on'} style={{ position: 'absolute', right: '16px', top: '152px', height: '28px', padding: '0 8px', fontSize: '12px', boxShadow: 'var(--ring-2), 0 3px 0 0 var(--ink)', background: tilt.state === 'on' ? PINKL : CREAM }}>{tilt.state === 'on' ? 'Tilt: on' : tilt.state === 'ask' ? 'Tap to allow tilt' : 'Tilt: off'}</button>}
          {live && <div style={{ position: 'absolute', left: 0, right: 0, bottom: '104px', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ pointerEvents: 'auto' }}><ReactionBar compact onReact={(k) => { play('tap'); live.api.react(k); }} /></span></div>}
        </>
      )}

      {phase === 'paused' && (
        <Sheet title="Paused">
          <button type="button" class="px-btn pink" onClick={resume} style={{ height: '52px', fontSize: '20px' }}>Carry on</button>
          <button type="button" class="px-btn" onClick={onAgain} style={{ height: '48px', fontSize: '17px' }}>Restart</button>
          <button type="button" class="px-btn" onClick={onExit} style={{ height: '48px', fontSize: '17px' }}>Quit the race</button>
        </Sheet>
      )}
      {confirmLeave && phase !== 'results' && (
        <Sheet title="Leave the race?">
          <span style={{ fontSize: '14px', fontWeight: 600, textAlign: 'center', color: 'var(--ink-2)' }}>Your friends carry on without you.</span>
          <button type="button" class="px-btn pink" onClick={() => setConfirmLeave(false)} style={{ height: '52px', fontSize: '20px' }}>Keep racing</button>
          <button type="button" class="px-btn" onClick={onExit} style={{ height: '48px', fontSize: '17px' }}>Leave</button>
        </Sheet>
      )}
      {phase === 'results' && results && (
        <Results track={setup.track} rows={results.rows} best={results.best} newBest={results.newBest} note={results.note}
          onDone={onExit} onAgain={onAgain} againLabel={live ? (live.host ? 'Race again' : 'Back to lobby') : 'Race again'} />
      )}
    </div>
  );
}

const centreCol = { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } as const;
const hudLabel = { fontSize: '14px', lineHeight: '15px', fontWeight: 700, color: '#A58BA3' } as const;
const hudValue = { fontSize: '17px', lineHeight: '20px' } as const;
const panel = (pink: boolean) => ({
  background: pink ? PINK : CREAM,
  boxShadow: pink ? `var(--ring-4), 0 6px 0 0 var(--ink), inset 0 4px 0 0 ${PINKL}, inset 0 -4px 0 0 var(--pink-dark)` : 'var(--ring-4), 0 6px 0 0 var(--ink)',
});

const Sheet = ({ title, children }: { title: string; children: preact.ComponentChildren }) => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 32px', background: 'rgba(59,31,53,.35)' }}>
    <div class="lk-pop-in" role="dialog" aria-label={title} style={{ width: '100%', maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '14px', padding: '18px 18px 22px', boxSizing: 'border-box', background: CREAM, boxShadow: 'var(--ring-4), var(--block-8)' }}>
      <h2 style={{ margin: 0, fontSize: '26px', lineHeight: '30px', textAlign: 'center' }}>{title}</h2>
      {children}
    </div>
  </div>
);

type InputRef = { current: { left: boolean; right: boolean; drift: boolean; item: boolean; brake: boolean } };

const TILT_KEY = 'locket.rally.tilt';
const DEAD_DEG = 3, FULL_DEG = 18; // tilt the phone a little past 3 degrees to start turning; 18 degrees is full lock
type TiltState = 'off' | 'on' | 'paused' | 'ask'; // off: no sensor here; ask: iOS needs a tap to allow it
/** Steers from the phone's sideways tilt (decision 90) into `input.current.tilt`, -1..1; the buttons still override it. */
function useTilt(input: { current: { tilt: number } }) {
  const want = () => { try { return localStorage.getItem(TILT_KEY) !== '0'; } catch { return true; } };
  const [state, setState] = useState<TiltState>(() => (typeof DeviceOrientationEvent === 'undefined' ? 'off' : want() ? 'on' : 'paused'));
  const stateRef = useRef(state); stateRef.current = state;
  useEffect(() => {
    if (state === 'off') return;
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    let seen = false;
    const onTilt = (e: DeviceOrientationEvent) => {
      seen = true;
      if (stateRef.current !== 'on' || e.gamma === null || e.beta === null) { input.current.tilt = 0; return; }
      // portrait: gamma is the sideways tilt; turned on its side, beta is
      const ang = (screen.orientation?.angle ?? 0) % 360;
      const g = ang === 90 ? e.beta : ang === 270 ? -e.beta : ang === 180 ? -e.gamma : e.gamma;
      const a = Math.abs(g);
      input.current.tilt = a < DEAD_DEG ? 0 : Math.sign(g) * Math.min(1, (a - DEAD_DEG) / (FULL_DEG - DEAD_DEG));
    };
    window.addEventListener('deviceorientation', onTilt);
    // iOS only hands out the sensor after a tap; until then show the button that asks
    if (state === 'on' && D.requestPermission) void D.requestPermission().then((r) => { if (r !== 'granted') setState('ask'); }, () => setState('ask'));
    // no reading at all after a while: a laptop, so hide the button
    const t = setTimeout(() => { if (!seen && !D.requestPermission) setState('off'); }, 2500);
    return () => { window.removeEventListener('deviceorientation', onTilt); clearTimeout(t); input.current.tilt = 0; };
  }, [state === 'off']);
  const toggle = () => {
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (state === 'ask') { void D.requestPermission?.().then((r) => setState(r === 'granted' ? 'on' : 'ask')); return; }
    const on = state !== 'on';
    try { localStorage.setItem(TILT_KEY, on ? '1' : '0'); } catch { /* fine */ }
    input.current.tilt = 0;
    setState(on ? 'on' : 'paused');
  };
  return { state, toggle };
}
/** ◀ ▶ DRIFT ITEM. Each button tracks its own finger, so you can hold a direction and DRIFT together. */
function Controls({ input }: { input: InputRef }) {
  const [on, setOn] = useState({ left: false, right: false, drift: false, item: false });
  const press = (k: 'left' | 'right' | 'drift' | 'item', v: boolean) => {
    if (k === 'item') { if (v) input.current.item = true; }
    else input.current[k] = v;
    setOn((o) => (o[k] === v ? o : { ...o, [k]: v }));
  };
  const btn = (k: 'left' | 'right' | 'drift' | 'item', label: string, x: number, w: number, children: preact.ComponentChildren, pink = false) => (
    <button type="button" aria-label={label} aria-pressed={k === 'item' ? undefined : on[k]}
      onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); press(k, true); }}
      onPointerUp={() => press(k, false)} onPointerCancel={() => press(k, false)} onLostPointerCapture={() => press(k, false)}
      onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) { press(k, true); setTimeout(() => press(k, false), 200); } }}
      style={{
        position: 'absolute', left: `${x}px`, bottom: '28px', width: `${w}px`, height: '64px', padding: 0, border: 0, borderRadius: 0, touchAction: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', fontFamily: 'inherit', fontWeight: 700, fontSize: '16px', color: INK,
        background: pink ? PINK : on[k] && k === 'drift' ? PINKL : CREAM, cursor: 'pointer',
        transform: on[k] ? 'translateY(4px)' : undefined,
        boxShadow: pink ? `var(--ring-4), 0 ${on[k] ? 4 : 8}px 0 0 var(--ink), inset 0 4px 0 0 ${PINKL}, inset 0 -4px 0 0 var(--pink-dark)` : `var(--ring-4), 0 ${on[k] ? 4 : 8}px 0 0 var(--ink), inset 0 -4px 0 0 var(--shade)`,
      }}>{children}</button>
  );
  return (
    <>
      {btn('left', 'Steer left', 18, 72, <Icon g={G.left} px={4} />)}
      {btn('right', 'Steer right', 106, 72, <Icon g={G.right} px={4} />)}
      {btn('drift', 'Drift (hold while turning)', 206, 80, <><Icon g={G.spark} px={2} c={{ X: 'var(--pink-dark)' }} /><span>DRIFT</span></>)}
      {btn('item', 'Use item', 302, 72, <><Icon g={G.gift} px={4} c={{ X: INK, P: 'var(--pink-hot)', C: CREAM }} /><span>ITEM</span></>, true)}
    </>
  );
}

const CSS = `
.rl-banner { animation: rl-banner 1.3s steps(10) both; }
@keyframes rl-banner { 0% { transform: scale(.4); opacity: 0; } 15% { transform: scale(1.15); opacity: 1; } 25% { transform: none; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-16px); } }
.rl-pop { animation: rl-pop .3s steps(4) both; display: block; }
@keyframes rl-pop { from { transform: scale(.3); } 60% { transform: scale(1.2); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .rl-banner, .rl-pop { animation: none; } }
`;

function RaceReaction({ react, id }: { react: Room['react']; id: string }) {
  return <ReactionBubble r={useReaction(react, id)} left={-4} top={-30} />;
}
