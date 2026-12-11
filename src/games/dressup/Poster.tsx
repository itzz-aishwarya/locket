// Dress-Up Day's poster on its Games card (350 × 200): you on a little runway under a spotlight, a crown bobbing over
// your head, trying on outfits in today's theme colours (a puff of sparkles at each change), with today's theme on a
// hanging sign. The top-left corner stays clear for the card's title. With reduced motion it stays on your own look.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { COLOURS, itemsFor, type Look } from '../../avatar/catalog';
import { useProfile } from '../../state/profile';
import { Crown, INK, Sparkle } from './art';
import { dayKey, themeFor } from './themes';

const STEP = 1500; // ms per outfit

/** Your look, then three tries in the theme's colours. */
function tries(look: Look, hint: string[]): Look[] {
  const col = (name: string) => Math.max(0, COLOURS.outfit.findIndex((s) => s.name === name));
  return [look, ...hint.map((h, i) => ({
    ...look,
    outfit: { style: (look.outfit.style + 3 * (i + 1)) % itemsFor(look.body).outfit.length, color: col(h) },
    hair: i === 1 ? { ...look.hair, style: (look.hair.style + 4) % itemsFor(look.body).hair.length } : look.hair,
  }))];
}

export function Poster() {
  const profile = useProfile();
  const theme = themeFor(dayKey());
  const looks = useMemo(() => (profile ? tries(profile.look, theme.hint) : []), [profile, theme]);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still) return;
    const t = setInterval(() => setN((x) => x + 1), STEP);
    return () => clearInterval(t);
  }, []);
  const look = looks.length ? looks[n % looks.length] : null;
  const AX = 196, AY = 30; // avatar's top-left (3×: 102 × 150)

  return (
    <div role="img" aria-label={`Dress-Up Day: you on a runway trying on outfits for today's theme, ${theme.name}`}
      style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: 'repeating-linear-gradient(90deg, #FCE3EE 0 16px, #F9D8E5 16px 20px)' }}>
      <style>{'@keyframes dd-puff{0%{opacity:0;transform:scale(.4)}30%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-6px)}}.dd-puff{animation:dd-puff .6s steps(5) both}@keyframes dd-bulb{50%{background:#FFF4C2}}.dd-bulb{animation:dd-bulb 1.2s steps(1,end) infinite}@media (prefers-reduced-motion:reduce){.dd-puff{animation:none;opacity:0}.dd-bulb{animation:none}}'}</style>

      {/* spotlight */}
      <span aria-hidden="true" style={{ position: 'absolute', left: `${AX - 40}px`, top: 0, width: '182px', height: '172px', background: 'linear-gradient(rgba(255,255,255,.75), rgba(255,255,255,.15))', clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)' }} />
      {/* curtains and valance */}
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: '26px', height: '200px', background: 'repeating-linear-gradient(90deg, var(--pink-dark) 0 8px, #D9708F 8px 12px)', boxShadow: `4px 0 0 0 ${INK}` }} />
      <span aria-hidden="true" style={{ position: 'absolute', right: 0, top: 0, width: '26px', height: '200px', background: 'repeating-linear-gradient(90deg, #D9708F 0 4px, var(--pink-dark) 4px 12px)', boxShadow: `-4px 0 0 0 ${INK}` }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '8px', background: 'var(--pink-dark)', boxShadow: `0 4px 0 0 ${INK}` }} />

      {/* the theme on a sign hung from two nails (below the card's title) */}
      <span aria-hidden="true" style={{ position: 'absolute', left: '58px', top: '46px', width: '8px', height: '6px', background: INK }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: '134px', top: '46px', width: '8px', height: '6px', background: INK }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: '60px', top: '50px', width: '4px', height: '28px', background: INK }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: '136px', top: '50px', width: '4px', height: '28px', background: INK }} />
      <div style={{ position: 'absolute', left: '36px', top: '74px', width: '128px', boxSizing: 'border-box', padding: '6px 8px 8px', background: 'var(--cream)', boxShadow: `var(--ring-4), 0 6px 0 0 ${INK}`, display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'center' }}>
        <span style={{ fontSize: '10px', lineHeight: '12px', fontWeight: 700, letterSpacing: '1px', color: '#C06A8A' }}>TODAY'S THEME</span>
        <b style={{ fontSize: '16px', lineHeight: '18px', color: INK }}>{theme.name}</b>
        <span style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '3px' }}>
          {theme.hint.map((h) => <span key={h} style={{ width: '12px', height: '12px', background: COLOURS.outfit.find((s) => s.name === h)?.hex, boxShadow: 'var(--ring-2)' }} />)}
        </span>
      </div>

      {/* the runway */}
      <span aria-hidden="true" style={{ position: 'absolute', left: '26px', right: '26px', bottom: 0, height: '30px', background: 'var(--pink)', boxShadow: `0 -4px 0 0 ${INK}, inset 0 8px 0 0 var(--cream), inset 0 12px 0 0 ${INK}` }} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <span key={i} class="dd-bulb" aria-hidden="true" style={{ position: 'absolute', left: `${44 + i * 42}px`, bottom: '7px', width: '8px', height: '8px', background: '#FFD86A', boxShadow: 'var(--ring-2)', animationDelay: `${(i % 2) * 0.6}s` }} />
      ))}

      {/* you, with the crown */}
      <span aria-hidden="true" style={{ position: 'absolute', left: `${AX + 21}px`, top: '166px', width: '60px', height: '8px', borderRadius: '50%', background: 'rgba(90,58,87,.25)' }} />
      {look && <span aria-hidden="true" style={{ position: 'absolute', left: `${AX}px`, top: `${AY}px` }}><Avatar look={look} width={102} height={150} alive /></span>}
      <span class="lk-bob" aria-hidden="true" style={{ position: 'absolute', left: `${AX + 34}px`, top: '12px' }}><Crown px={3} /></span>
      {!still && <span key={n} aria-hidden="true">
        {[[-8, 40], [96, 54], [4, 110], [90, 120]].map(([x, y], i) => (
          <span key={i} class="dd-puff" style={{ position: 'absolute', left: `${AX + x}px`, top: `${AY + y}px`, animationDelay: `${i * 0.05}s` }}>
            <svg width="12" height="12" viewBox="0 0 3 3" shape-rendering="crispEdges"><path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" /></svg>
          </span>
        ))}
      </span>}
      <Sparkle left={176} top={30} d={0.3} />
      <Sparkle left={300} top={44} d={1.0} />
      <Sparkle left={296} top={120} d={0.6} size={9} />
      <Sparkle left={46} top={150} d={1.3} size={9} />
    </div>
  );
}
