// Sounds and music (M7), made in code with Web Audio: soft square/triangle chiptune, no audio files.
// Effects follow what changes in the game (coins, planting, watering, harvests, unlocks), so the game code stays silent.
// Phones only allow audio after a tap, so everything starts on the first tap.
import { type Game, getGame, onGame } from '../state/game';
import { getOptions, onOptions } from '../state/options';

let ctx: AudioContext | null = null;
let fx: GainNode, music: GainNode;

const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
// 'ambient', like games: Locket's tune and sounds mix with music you're already playing (it isn't paused), and Locket
// never shows up as "Now Playing" on the Lock Screen. With the ring/silent switch on silent, Locket stays quiet.
if (session) try { session.type = 'ambient'; } catch { /* older iOS */ }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    fx = ctx.createGain(); fx.gain.value = 0.16; fx.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0; music.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().then(startMusic, () => {});
  return ctx;
}

/** Older iPhones only unlock audio when a sound starts inside a tap (touchend/click): play one silent sample. */
let unlocked = false;
function unlockAudio() {
  const a = audio();
  if (!a) return;
  if (!unlocked) {
    const src = a.createBufferSource();
    src.buffer = a.createBuffer(1, 1, 22050);
    src.connect(a.destination);
    src.start(0);
    unlocked = true;
  }
  startMusic();
}

/** One note: frequency (Hz), start offset and length (s), wave, volume, and an optional slide to another pitch. */
function note(out: GainNode, f: number, at: number, len: number, type: OscillatorType = 'square', vol = 1, slideTo?: number) {
  const a = ctx!, t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + len + 0.02);
}

const N = (semis: number) => 523.25 * 2 ** (semis / 12); // semitones from C5

export type Sfx = 'tap' | 'plant' | 'water' | 'shoo' | 'harvest' | 'coins' | 'unlock' | 'gift' | 'message' | 'step' | 'push' | 'bump' | 'wrap' | 'win';
const SFX: Record<Sfx, () => void> = {
  tap: () => note(fx, N(7), 0, 0.05, 'square', 0.5),
  plant: () => { note(fx, N(-5), 0, 0.08, 'triangle', 1, N(0)); note(fx, N(4), 0.07, 0.1, 'square', 0.6); },
  water: () => [0, 0.06, 0.12, 0.18].forEach((t, i) => note(fx, N(12 - i * 2), t, 0.06, 'triangle', 0.9)),
  shoo: () => note(fx, N(5), 0, 0.18, 'square', 0.6, N(-10)),
  harvest: () => [0, 4, 7, 12].forEach((s, i) => note(fx, N(s), i * 0.07, 0.12, 'square', 0.6)),
  coins: () => { note(fx, N(14), 0, 0.07, 'square', 0.6); note(fx, N(19), 0.07, 0.16, 'square', 0.6); },
  unlock: () => [0, 4, 7, 11, 12].forEach((s, i) => note(fx, N(s - 5), i * 0.09, 0.2, 'triangle', 1)),
  gift: () => [12, 7, 4, 7, 12, 16].forEach((s, i) => note(fx, N(s), i * 0.08, 0.14, 'square', 0.5)),
  message: () => { note(fx, N(9), 0, 0.08, 'triangle', 0.8); note(fx, N(16), 0.09, 0.14, 'triangle', 0.8); },
  // Wrap It Up!: soft steps, a low shove, a blocked bump, a chime when a gift lands on a heart, a fanfare when all are wrapped
  step: () => note(fx, N(12), 0, 0.03, 'triangle', 0.25),
  push: () => note(fx, N(-12), 0, 0.07, 'square', 0.35, N(-15)),
  bump: () => note(fx, N(-17), 0, 0.06, 'triangle', 0.5),
  wrap: () => { note(fx, N(16), 0, 0.08, 'triangle', 0.8); note(fx, N(23), 0.07, 0.18, 'triangle', 0.8); },
  win: () => [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => note(fx, N(s), i * 0.08, i === 6 ? 0.4 : 0.12, 'square', 0.5)),
};

/** For checks: is audio running, and is the music loop on? */
export const audioState = () => ({ audio: ctx?.state ?? "none", music: !!timer });

export function play(s: Sfx) {
  if (!getOptions().sounds || !audio()) return;
  SFX[s]();
}

// ---------- music: a slow pentatonic lullaby over a soft bass, looped (16 beats at 84 bpm) ----------
const MELODY = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2, 0, -3]; // semitones from C5, one per beat (NaN = rest)
const BASS = [-24, -24, -17, -17, -15, -15, -20, -20];             // two beats each
const BEAT = 60 / 84;
let timer = 0, nextBar = 0;

function scheduleBar() {
  const a = ctx!, t0 = nextBar - a.currentTime;
  MELODY.forEach((s, i) => { if (i % 4 !== 3 || i === 15) note(music, N(s), t0 + i * BEAT, BEAT * 0.9, 'triangle', 0.5); });
  BASS.forEach((s, i) => note(music, N(s), t0 + i * 2 * BEAT, BEAT * 1.8, 'triangle', 0.35));
  nextBar += MELODY.length * BEAT;
}

function startMusic() {
  if (timer || !getOptions().music || document.hidden || !ctx || ctx.state !== 'running') return;
  music.gain.setTargetAtTime(0.07, ctx!.currentTime, 0.5);
  nextBar = Math.max(nextBar, ctx!.currentTime + 0.1);
  scheduleBar();
  timer = window.setInterval(() => { if (nextBar - ctx!.currentTime < 2) scheduleBar(); }, 500);
}
function stopMusic() {
  clearInterval(timer); timer = 0;
  if (ctx) music.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
}

// ---------- wiring ----------
let prev: Game = getGame();
function onChange(g: Game) {
  const p = prev; prev = g;
  if (g.unlocked.filter(Boolean).length > p.unlocked.filter(Boolean).length) play('unlock');
  else if (g.harvests > p.harvests) play('harvest');
  else if (g.plantCount > p.plantCount) play('plant');
  else if (g.coins > p.coins) play('coins');
  else if (g.plots.some((x, i) => x?.wet && !p.plots[i]?.wet)) play('water');
  else if (g.plots.some((x, i) => p.plots[i]?.need === 'bugs' && x && !x.need)) play('shoo');
}

export function initSound() {
  if (import.meta.env.DEV) (window as unknown as { __sound: typeof audioState }).__sound = audioState;
  onGame(onChange);
  // Phones allow sound to start only inside a tap; which tap event counts differs by browser, so listen to all three.
  for (const t of ['pointerdown', 'touchend', 'click']) document.addEventListener(t, unlockAudio, true);
  document.addEventListener('pointerdown', (e) => { if ((e.target as Element | null)?.closest?.('button')) play('tap'); }, true);
  document.addEventListener('visibilitychange', () => (document.hidden ? stopMusic() : startMusic()));
  onOptions((o) => (o.music ? startMusic() : stopMusic()));
}
