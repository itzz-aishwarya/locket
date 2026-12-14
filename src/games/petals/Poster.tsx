// Catch the Petals' poster on its Games card: you (your own avatar, at 3×) on the grass holding the basket, while a petal,
// a strawberry and a golden heart drop into it in turn (right of the card's title) and blossoms drift down the sky; a bee buzzes about on the left.
// The game's own pixel art; the top-left stays clear for the card's title. With reduced motion it holds still mid-fall.
import { Avatar } from '../../avatar/Avatar';
import { useProfile } from '../../state/profile';
import { PixelIcon } from '../../ui/icons';
import { BASKET, colours, type Grid, things } from './sprites';
import { isBoy } from '../../ui/theme';

const AV_LEFT = 230, AV_TOP = 40, Z = 3; // the avatar box (102×150) and the art scale
const BASKET_X = AV_LEFT + (102 - BASKET[0].length * Z) / 2, BASKET_Y = AV_TOP + 75;

const CSS = `
.ptp-fall { animation: ptp-fall 2.7s steps(27) infinite both; }
@keyframes ptp-fall { 0% { transform: translateY(-48px); opacity: 1; } 78% { transform: translateY(104px); opacity: 1; } 80%, 100% { transform: translateY(104px); opacity: 0; } }
.ptp-drift { animation: ptp-drift 6s steps(40) infinite both; }
@keyframes ptp-drift { 0% { transform: translate(0, -60px); opacity: 0; } 8% { opacity: 1; } 50% { transform: translate(34px, 40px); } 92% { opacity: 1; } 100% { transform: translate(8px, 140px); opacity: 0; } }
.ptp-buzz { animation: ptp-buzz 3.2s steps(16) infinite; }
@keyframes ptp-buzz { 0%, 100% { transform: translate(0, 0); } 25% { transform: translate(18px, -10px); } 50% { transform: translate(34px, 2px); } 75% { transform: translate(14px, 10px); } }
.ptp-wing0 { animation: ptp-wing 0.24s steps(1, end) infinite; }
.ptp-wing1 { animation: ptp-wing 0.24s steps(1, end) -0.12s infinite; }
@keyframes ptp-wing { 0% { opacity: 1; } 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .ptp-fall, .ptp-drift, .ptp-buzz, .ptp-wing0, .ptp-wing1 { animation: none; } .ptp-wing1 { opacity: 0; } }
`;

const Sprite = ({ grid, left, top, px = Z, cls, d = 0 }: { grid: Grid; left: number; top: number; px?: number; cls?: string; d?: number }) => (
  <span class={cls} aria-hidden="true" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, display: 'flex', animationDelay: `${d}s` }}>
    <PixelIcon grid={grid} colours={colours(grid)} px={px} />
  </span>
);

export function Poster() {
  const profile = useProfile(), T = things(), boy = isBoy();
  const BEE = T.bugB, BLOSSOM = T.blossom, CLOUD = T.cloud, DAISY = T.daisy, GOLD = T.gold, LADYBIRD = T.bugA, PETAL = T.petal, STRAWBERRY = T.fruitA;
  return (
    <div role="img" aria-label={boy ? 'Catch the Comets: you hold a bucket as comets, gems and a gold star fall into it' : 'Catch the Petals: you hold a basket as petals, fruit and a golden heart fall into it'} style={{ position: 'relative', width: '350px', height: '200px', overflow: 'hidden', background: boy ? '#1A2350' : 'linear-gradient(#BFE3F5 0 40px, #C8E5F5 40px 80px, #D6E8F6 80px 116px, #E6E7F3 116px 146px, #FCE3EE 146px)' }}>
      <style>{CSS}</style>
      <Sprite grid={CLOUD} left={276} top={10} />
      <Sprite grid={CLOUD} left={150} top={52} px={2} />
      <span aria-hidden="true" style={{ position: 'absolute', left: '-50px', bottom: '18px', width: '260px', height: '90px', borderRadius: '50%', background: boy ? '#55658A' : '#DCEFCB' }} />
      <span aria-hidden="true" style={{ position: 'absolute', right: '-70px', bottom: '14px', width: '300px', height: '76px', borderRadius: '50%', background: boy ? '#3F4C70' : '#C6E6AE' }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '28px', background: boy ? '#A9B8CC' : '#A9D58F', boxShadow: `inset 0 4px 0 0 ${boy ? '#7F8FB0' : '#95C97B'}` }} />

      <Sprite grid={DAISY} left={14} top={160} px={2} />
      <Sprite grid={BLOSSOM} left={40} top={168} px={2} />
      <Sprite grid={BLOSSOM} left={330} top={164} px={2} />
      <Sprite grid={DAISY} left={176} top={170} px={2} />
      <Sprite grid={LADYBIRD} left={110} top={174} px={2} />

      {/* blossoms drifting down the sky, below the title */}
      <Sprite grid={PETAL} left={36} top={104} px={2} cls="ptp-drift" />
      <Sprite grid={PETAL} left={150} top={110} px={2} cls="ptp-drift" d={-2.2} />
      <Sprite grid={BLOSSOM} left={100} top={100} px={2} cls="ptp-drift" d={-4.1} />
      <Sprite grid={PETAL} left={196} top={120} px={2} cls="ptp-drift" d={-3.3} />

      {/* a bee buzzing about */}
      <span class="ptp-buzz" aria-hidden="true" style={{ position: 'absolute', left: '64px', top: '120px', width: '33px', height: '24px' }}>
        <span class="ptp-wing0" style={{ position: 'absolute', inset: 0, display: 'flex' }}><PixelIcon grid={BEE[0]} colours={colours(BEE[0])} px={3} /></span>
        <span class="ptp-wing1" style={{ position: 'absolute', inset: 0, display: 'flex' }}><PixelIcon grid={BEE[1]} colours={colours(BEE[1])} px={3} /></span>
      </span>

      <span aria-hidden="true" style={{ position: 'absolute', left: `${AV_LEFT + 26}px`, top: '186px', width: '50px', height: '6px', background: 'rgba(90,58,87,.22)' }} />
      {profile && <span style={{ position: 'absolute', left: `${AV_LEFT}px`, top: `${AV_TOP}px`, display: 'flex' }}><Avatar look={profile.look} width={102} height={150} alive /></span>}

      {/* things dropping into the basket, one after another */}
      {/* (their resting place, with reduced motion, is in the sky just above your head) */}
      <Sprite grid={PETAL} left={BASKET_X + 4} top={14} cls="ptp-fall" />
      <Sprite grid={STRAWBERRY} left={BASKET_X + 24} top={6} cls="ptp-fall" d={-1.8} />
      <Sprite grid={GOLD} left={BASKET_X + 14} top={10} cls="ptp-fall" d={-0.9} />

      <Sprite grid={T.basket} left={BASKET_X} top={BASKET_Y} />
      <svg class="lk-twinkle" width="9" height="9" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: `${BASKET_X - 10}px`, top: `${BASKET_Y - 8}px` }}>
        <path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
      </svg>
      <svg class="lk-twinkle" width="9" height="9" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: `${BASKET_X + 58}px`, top: `${BASKET_Y - 14}px`, animationDelay: '0.9s' }}>
        <path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
      </svg>
    </div>
  );
}
