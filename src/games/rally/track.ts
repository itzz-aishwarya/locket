// A lap as a list of short road segments (Out Run style). Each segment has a curve (how much the road bends, which the
// renderer accumulates into a sideways offset and the karts feel as a pull to the outside) and the road's height at its
// start (hills). Roadside props, the item-box rows and the arches are placed on segments once per track.
import { trackSkin, type TrackId } from './data';

export const SEG = 20; // world units per segment (two segments make one stripe of the road)
export const RW = 375; // road half-width in world units
export const CURVE_K = 3.8e-4; // curve 1 bends the road like the mockups (offset ≈ ½·k·z²)

export type Prop = { name: string; x: number; kind: 'side' | 'overhead' | 'float'; lift: number };
export type Track = {
  id: TrackId;
  n: number; // segments
  length: number; // world units per lap
  curve: Float32Array; // per segment, in mockup units (≈ -1.5 … 1.5)
  y: Float32Array; // road height at each segment's start
  props: (Prop[] | null)[];
  boxRows: number[]; // segments with a row of item boxes
};

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

const built = new Map<TrackId, Track>();
export function buildTrack(id: TrackId): Track {
  const hit = built.get(id);
  if (hit) return hit;
  const info = trackSkin(id); // the roadside is this phone's theme; the lap (sections) is shared
  const n = info.sections.reduce((a, s) => a + s[0], 0);
  const curve = new Float32Array(n), y = new Float32Array(n + 1);
  let i = 0, h = 0;
  for (const [len, c, climb] of info.sections) {
    const ramp = Math.max(1, Math.round(len * 0.22));
    for (let k = 0; k < len; k++, i++) {
      const inOut = k < ramp ? ease(k / ramp) : k >= len - ramp ? ease((len - k) / ramp) : 1;
      curve[i] = c * inOut;
      y[i] = h + climb * ease(k / len);
    }
    h += climb;
  }
  y[n] = y[0];

  // roadside props: alternating sides, a signpost on the outside before each bend, arches over the road
  const props: (Prop[] | null)[] = new Array(n).fill(null);
  const add = (seg: number, p: Prop) => { const s = ((seg % n) + n) % n; (props[s] ??= []).push(p); };
  const r = rand(id.length * 977 + n);
  const width = (name: string) => info.props[name].rect[2];
  let k = 0;
  for (let s = 6; s < n - 2; s += 9 + Math.floor(r() * 4)) {
    const sideOf = k % 2 ? 1 : -1;
    const name = info.plan[Math.floor(k / 2 + (sideOf > 0 ? 1 : 0)) % info.plan.length];
    add(s, { name, kind: 'side', lift: 0, x: sideOf * (RW * 1.22 + width(name) * 2.3 + r() * RW * 0.5) });
    if (r() < 0.35) { // a second row further out, for depth
      const far = info.plan[(k + 3) % info.plan.length];
      add(s + 4, { name: far, kind: 'side', lift: 0, x: sideOf * (RW * 2.4 + width(far) * 2.3 + r() * RW * 1.2) });
    }
    k++;
  }
  for (let s = 0; s < n; s++) { // signs where a bend starts
    const c = curve[s], prev = curve[(s - 1 + n) % n];
    if (Math.abs(prev) < 0.05 && Math.abs(c) >= 0.05) {
      const dir = Math.sign(c);
      for (let j = 0; j < 3; j++) add(s - 18 + j * 10, { name: dir > 0 ? 'sign_right' : 'sign_left', kind: 'side', lift: 0, x: -dir * (RW * 1.3 + 90) });
    }
  }
  if (info.overhead) { add(Math.round(n * 0.3), { name: info.overhead, kind: 'overhead', lift: 0, x: 0 }); add(Math.round(n * 0.72), { name: info.overhead, kind: 'overhead', lift: 0, x: 0 }); }
  if (info.floaters) {
    for (let s = 10; s < n; s += 22 + Math.floor(r() * 18)) {
      const sd = r() < 0.5 ? -1 : 1;
      add(s, { name: info.floaters, kind: 'float', lift: 50 + r() * 60, x: sd * (RW * (1.4 + r() * 2.2)) });
    }
  }
  const boxRows = [0.16, 0.42, 0.63, 0.86].map((f) => Math.round(n * f));
  const t: Track = { id, n, length: n * SEG, curve, y, props, boxRows };
  built.set(id, t);
  return t;
}

/** Segment index for a distance along the track (any lap). */
export const segAt = (t: Track, d: number) => ((Math.floor(d / SEG) % t.n) + t.n) % t.n;
/** Road height at a distance (interpolated). */
export function heightAt(t: Track, d: number) {
  const pos = ((d % t.length) + t.length) % t.length, i = Math.floor(pos / SEG), f = (pos - i * SEG) / SEG;
  return t.y[i] + (t.y[i + 1] - t.y[i]) * f;
}
/** The road's bend at a distance. */
export const curveAt = (t: Track, d: number) => t.curve[segAt(t, d)];
