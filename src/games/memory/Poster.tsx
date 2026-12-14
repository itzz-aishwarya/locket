// Memory Locket's poster on its Games card: you beside a little table of face-down locket cards. Two turn over and miss,
// then a star pair and a heart pair are found with a sparkle (and you hop), then the cards turn back and it plays again.
// With reduced motion it shows the two pairs found.
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { useProfile } from '../../state/profile';
import { Back, Face, Sparkle } from './Card';
import { PAL, pictures } from './pictures';
import { isBoy } from '../../ui/theme';
import { PixelIcon } from '../../ui/icons';

const LOOP = 6400, STEP = 80, FLIP = 240;
const CW = 46, CH = 58, GAP = 10, X0 = 122, Y0 = [62, 130];
const PICS = ['heart', 'star', 'cupcake', 'heart', 'bow', 'star', 'flower', 'cupcake'];
// per card: when it turns over [ms, up]; everything turns back at 5900
const EVENTS: Record<number, [number, boolean][]> = {
  0: [[500, true], [1900, false], [4300, true]],
  5: [[1000, true], [1900, false], [3000, true]],
  1: [[2500, true]],
  3: [[3800, true]],
};
const FOUND: [number, number[]][] = [[3000, [1, 5]], [4300, [0, 3]]];
const RESET = 5900;

function cardAt(i: number, t: number) {
  const ev = [...(EVENTS[i] ?? []), ...(EVENTS[i] ? [[RESET, false] as [number, boolean]] : [])];
  let up = false, from = false, at = -1e9;
  for (const [te, u] of ev) if (te <= t) { from = up; up = u; at = te; }
  const dt = t - at;
  if (dt >= FLIP) return { face: up, sx: 1 };
  const sx = Math.round(Math.abs(1 - dt / (FLIP / 2)) * 4) / 4; // stepped squash
  return { face: dt < FLIP / 2 ? from : up, sx: Math.max(sx, 0.08) };
}

export function MemoryPoster() {
  const profile = useProfile();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [t, setT] = useState(still ? 5000 : 0);
  useEffect(() => {
    if (still) return;
    let raf = 0, last = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (now - last >= STEP) { last = now; setT((now - t0) % LOOP); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const found = FOUND.filter(([at]) => t >= at + FLIP && t < RESET);
  const fresh = FOUND.filter(([at]) => t >= at + FLIP && t < at + FLIP + 900);
  const hop = fresh.length && t % 600 < 300 ? -8 : 0;

  return (
    <div role="img" aria-label={isBoy() ? 'Memory Vault: you beside a table of vault cards, turning them over to find matching pairs' : 'Memory Locket: you beside a table of locket cards, turning them over to find matching pairs'}
      style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: 'conic-gradient(#FCE3EB 25%, #F9D5E1 0 50%, #FCE3EB 0 75%, #F9D5E1 0) 0 0 / 32px 32px' }}>
      {/* the table */}
      <span aria-hidden="true" style={{ position: 'absolute', left: '108px', top: '50px', width: '242px', height: '156px', background: '#C9B3E6', boxShadow: 'inset 4px 4px 0 0 var(--lilac), 0 0 0 4px var(--ink)' }} />
      <span aria-hidden="true" class="lk-bob" style={{ position: 'absolute', left: '286px', top: '8px' }}><PixelIcon grid={pictures()[isBoy() ? {heart: 'rocket', star: 'gem', flower: 'planet', cat: 'dino', bunny: 'robot', cake: 'trophy'}['heart' as 'heart'] ?? Object.keys(pictures())[0] : 'heart']} colours={PAL} px={3} /></span>
      <span aria-hidden="true" class="lk-bob" style={{ position: 'absolute', left: '246px', top: '16px', animationDelay: '0.8s' }}><PixelIcon grid={pictures()[isBoy() ? {heart: 'rocket', star: 'gem', flower: 'planet', cat: 'dino', bunny: 'robot', cake: 'trophy'}['star' as 'heart'] ?? Object.keys(pictures())[0] : 'star']} colours={PAL} px={2} /></span>
      <Sparkle left={20} top={58} d={0.3} />
      <Sparkle left={326} top={40} d={1.2} />
      <Sparkle left={230} top={6} d={0.7} />

      {PICS.map((pic, i) => {
        const { face, sx } = cardAt(i, t);
        const got = found.find(([, cs]) => cs.includes(i));
        const x = X0 + (i % 4) * (CW + GAP), y = Y0[Math.floor(i / 4)];
        return (
          <span key={i} aria-hidden="true" style={{ position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${CW}px`, height: `${CH}px`, transform: `scaleX(${sx})`, boxShadow: '0 4px 0 0 var(--ink)' }}>
            {face ? <Face pic={pic} w={CW} h={CH} tint={got ? '#FFF0C2' : undefined} /> : <Back w={CW} h={CH} />}
          </span>
        );
      })}
      {fresh.flatMap(([, cs]) => cs).map((i) => {
        const x = X0 + (i % 4) * (CW + GAP), y = Y0[Math.floor(i / 4)];
        return [[-6, -6, 12], [CW - 6, -8, 10], [CW - 4, CH - 12, 12], [-8, CH - 16, 9]].map(([dx, dy, s], k) => (
          <Sparkle key={`${i}-${k}`} left={x + dx} top={y + dy} size={s} cls="" colour={k % 2 ? '#FFD86A' : '#FFFFFF'} />
        ));
      })}

      {profile && (
        <span aria-hidden="true" style={{ position: 'absolute', left: '18px', top: `${82 + hop}px` }}>
          <Avatar look={profile.look} width={76} height={112} alive />
        </span>
      )}
    </div>
  );
}
