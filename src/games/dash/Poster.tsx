// Petal Dash's poster on its Games card (350 × 200 = 175 × 100 art px at 2×): Candy Clouds (dash_poster_bg.png), with
// you — your own avatar in the jump pose — bobbing past an arc of spinning hearts, sparkles and a buzzing bee.
// The top-left stays clear for the card's title. Still with reduced motion.
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { DEFAULT_LOOK } from '../../avatar/catalog';
import { useProfile } from '../../state/profile';
import { asset, SPR, type SpriteName } from './assets';
import { buildHero, FH, FW } from './hero';

const Z = 2;
const CSS = `
.dp-bob { animation: dp-bob 1.6s steps(8) infinite; }
@keyframes dp-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
.dp-spin { animation: dp-spin .4s steps(4) infinite; }
@keyframes dp-spin { from { background-position-x: -${(SPR.heart.x) * Z}px; } to { background-position-x: -${(SPR.heart.x + 4 * SPR.heart.w) * Z}px; } }
.dp-tw { animation: dp-tw .56s steps(4) infinite; }
@keyframes dp-tw { from { background-position-x: 0; } to { background-position-x: -${4 * SPR.sparkle.w * Z}px; } }
.dp-wing { animation: dp-wing .16s steps(2) infinite; }
@keyframes dp-wing { from { background-position-x: 0; } to { background-position-x: -${2 * SPR.bee.w * Z}px; } }
.dp-buzz { animation: dp-buzz 3.4s steps(17) infinite; }
@keyframes dp-buzz { 0%, 100% { transform: translate(0, 0); } 25% { transform: translate(-16px, 8px); } 50% { transform: translate(-30px, -2px); } 75% { transform: translate(-12px, -8px); } }
@media (prefers-reduced-motion: reduce) { .dp-bob, .dp-spin, .dp-tw, .dp-wing, .dp-buzz { animation: none; } }
`;

const sprite = (name: SpriteName, left: number, top: number, f = 0) => {
  const s = SPR[name];
  return {
    position: 'absolute', left: `${left * Z}px`, top: `${top * Z}px`, width: `${s.w * Z}px`, height: `${s.h * Z}px`,
    background: `url(${asset('dash_sprites.png')}) -${(s.x + f * s.w) * Z}px -${s.y * Z}px / ${320 * Z}px ${134 * Z}px no-repeat`, imageRendering: 'pixelated',
  } as const;
};
// the sheet x of a sprite's first frame, for animations that step across its frames
const from0 = (name: SpriteName) => ({ backgroundPositionX: `-${SPR[name].x * Z}px` });

export function Poster() {
  const profile = useProfile();
  const look = profile?.look ?? DEFAULT_LOOK;
  const hero = useMemo(() => buildHero(look), [look]);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = cv.current?.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, FW, FH);
    g.drawImage(hero.jump, 0, 0);
  }, [hero]);
  return (
    <div role="img" aria-label="Petal Dash: you leap past a rainbow of hearts in Candy Clouds" style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: '#F4C2D8' }}>
      <style>{CSS}</style>
      <img src={asset('dash_poster_bg.png')} alt="" style={{ position: 'absolute', inset: 0, width: '350px', height: '200px', imageRendering: 'pixelated' }} />
      {([[96, 36], [110, 27], [124, 23], [138, 27], [152, 36]] as const).map(([x, y], i) => (
        <span key={i} class="dp-spin" aria-hidden="true" style={{ ...sprite('heart', x, y), animationDelay: `${-i * 0.1}s` }} />
      ))}
      {([[116, 18, 0], [92, 30, 0.2], [158, 46, 0.4]] as const).map(([x, y, d], i) => (
        <span key={i} class="dp-tw" aria-hidden="true" style={{ ...sprite('sparkle', x, y), ...from0('sparkle'), animationDelay: `${-d}s` }} />
      ))}
      <span class="dp-buzz" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
        <span class="dp-wing" style={{ ...sprite('bee', 152, 6), ...from0('bee') }} />
      </span>
      <span class="dp-bob" aria-hidden="true" style={{ position: 'absolute', left: `${50 * Z}px`, top: `${21 * Z}px`, display: 'block' }}>
        <canvas ref={cv} width={FW} height={FH} style={{ display: 'block', width: `${FW * Z}px`, height: `${FH * Z}px`, imageRendering: 'pixelated' }} />
      </span>
    </div>
  );
}
