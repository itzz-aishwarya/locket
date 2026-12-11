// Sweet Rally's poster on its Games card (350 × 200): the approved blossom-road art with YOUR kart (the one you last
// chose, with your own avatar driving) drifting after a friend, brought gently to life — blossoms drift across, the
// speed streaks flicker, sparkles twinkle on the gift boxes. The top-left stays clear for the card's title. With reduced
// motion it holds still.
import { useEffect, useState } from 'preact/hooks';
import { useProfile } from '../../state/profile';
import { BASE, defaultKart, KART_IDS, type KartId } from './data';
import { isBoy } from '../../ui/theme';
import { kartPicture } from './sprites';

const CSS = `
.rlp-petal { position: absolute; width: 6px; height: 4px; animation: rlp-drift 5s steps(40) infinite both; }
@keyframes rlp-drift { 0% { transform: translate(0, 0); opacity: 0; } 10% { opacity: 1; } 60% { transform: translate(-60px, 50px); opacity: 1; } 100% { transform: translate(-110px, 96px); opacity: 0; } }
.rlp-streak { position: absolute; width: 4px; height: 26px; background: #FFFFFF; animation: rlp-streak .5s steps(4) infinite; }
@keyframes rlp-streak { 0% { transform: translateY(-10px); opacity: 0; } 30% { opacity: .9; } 100% { transform: translateY(18px); opacity: 0; } }
.rlp-kart { position: absolute; left: 196px; top: 90px; width: 128px; height: 108px; image-rendering: pixelated; animation: rlp-bump .36s steps(2, end) infinite; }
@keyframes rlp-bump { 50% { transform: translateY(-2px); } }
@media (prefers-reduced-motion: reduce) { .rlp-petal, .rlp-streak, .rlp-kart { animation: none; } .rlp-streak { opacity: 0; } }
`;
const PETALS: [number, number, string, number][] = [[300, 40, 'var(--pink)', 0], [340, 70, '#FFFFFF', -1.2], [250, 52, 'var(--pink-dark)', -2.6], [320, 110, 'var(--pink)', -3.4], [226, 90, '#FFE6A1', -4.1], [290, 126, '#FFFFFF', -0.6]];
const DRIFT_RIGHT = 4; // the kart frame the approved poster uses

/** The kart you last picked in the game (the strawberry convertible until you pick one). */
const chosenKart = (): KartId => { try { const k = localStorage.getItem('locket.rally.kart'); return (KART_IDS as string[]).includes(k ?? '') ? (k as KartId) : defaultKart(); } catch { return defaultKart(); } };
const SPARKS: [number, number, string, number][] = [[300, 40, '#FFE6A1', 0], [340, 70, '#FFFFFF', -1.2], [250, 52, '#9FC8EE', -2.6], [320, 110, '#FFE6A1', -3.4], [226, 90, '#FFFFFF', -4.1], [344, 20, '#9FC8EE', -0.6]];

export function Poster() {
  const profile = useProfile();
  const [kart, setKart] = useState<string | null>(null);
  useEffect(() => {
    if (!profile) return;
    let on = true;
    void kartPicture(chosenKart(), profile.look, DRIFT_RIGHT).then((url) => on && setKart(url)).catch(() => {});
    return () => { on = false; };
  }, [profile?.look]);
  return (
    <div role="img" aria-label={isBoy() ? 'Turbo Rally: your kart drifts down a pine canyon road after a friend' : 'Sweet Rally: your kart drifts down a cherry blossom road after a friend'} style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden' }}>
      <style>{CSS}</style>
      <img src={`${BASE}rally_poster_bg${isBoy() ? '_boy' : ''}.png`} alt="" width={350} height={200} style={{ display: 'block', imageRendering: 'pixelated' }} />
      {kart && <img src={kart} alt="" class="rlp-kart" aria-hidden="true" />}
      {[[178, 160, 0], [166, 176, -0.2], [334, 158, -0.35]].map(([x, y, d], i) => <span key={i} class="rlp-streak" aria-hidden="true" style={{ left: `${x}px`, top: `${y}px`, animationDelay: `${d}s` }} />)}
      {(isBoy() ? SPARKS : PETALS).map(([x, y, c, d], i) => <span key={i} class="rlp-petal" aria-hidden="true" style={{ left: `${x}px`, top: `${y}px`, background: c, animationDelay: `${d}s` }} />)}
      <svg class="lk-twinkle" width="9" height="9" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: '206px', top: '146px' }}>
        <path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
      </svg>
      <svg class="lk-twinkle" width="9" height="9" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: '312px', top: '142px', animationDelay: '0.9s' }}>
        <path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
      </svg>
    </div>
  );
}
