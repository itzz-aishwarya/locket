// Gardenville's poster on its Games card: you, standing in the middle of a sunny garden, surrounded by ripe plants and
// bobbing fruit, veg and flowers — drawn from the game's own art, with your own avatar (so it changes with your look).
import { Avatar } from '../../avatar/Avatar';
import { CROPS, type CropKey } from '../../game/crops';
import { useProfile } from '../../state/profile';
import { CropIcon } from '../garden/Shop';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;

/** A whole ripe plant (its 24×32 art-px "ready" frame) at 2×. */
const Plant = ({ crop, left, bottom, flip = false }: { crop: CropKey; left: number; bottom: number; flip?: boolean }) => (
  <span aria-hidden="true" style={{ position: 'absolute', left: `${left}px`, bottom: `${bottom}px`, width: '48px', height: '64px', imageRendering: 'pixelated', transform: flip ? 'scaleX(-1)' : undefined, background: `url(${asset('plants_sheet.png')}) ${-3 * 24 * 2}px ${-CROPS[crop].row * 32 * 2}px / 288px 704px no-repeat` }} />
);
/** Produce floating around you, each bobbing on its own beat. */
const Float = ({ crop, left, top, size = 30, d = 0 }: { crop: CropKey; left: number; top: number; size?: number; d?: number }) => (
  <span class="lk-bob" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, display: 'flex', animationDelay: `${d}s` }}><CropIcon crop={crop} size={size} /></span>
);
const Sparkle = ({ left, top, d = 0 }: { left: number; top: number; d?: number }) => (
  <svg class="lk-twinkle" width="12" height="12" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true" style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, animationDelay: `${d}s` }}>
    <path fill="#FFFFFF" d="M1 0h1v1H1zM0 1h3v1H0zM1 2h1v1H1z" />
  </svg>
);

export function GardenPoster({ width = 350, height = 200 }: { width?: number; height?: number }) {
  const profile = useProfile();
  const cx = width / 2;
  return (
    <div role="img" aria-label="Gardenville: you among ripe flowers, fruit and veg" style={{ position: 'relative', width: `${width}px`, height: `${height}px`, overflow: 'hidden', background: 'linear-gradient(#BFE3F5 0%, #DCEBFA 45%, #FCE3EE 100%)' }}>
      <span aria-hidden="true" style={{ position: 'absolute', right: '18px', top: '10px', width: '54px', height: '54px', imageRendering: 'pixelated', background: `url(${asset('sun_sheet.png')}) 0 0 / 108px 54px no-repeat` }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: '-40px', bottom: '22px', width: '250px', height: '110px', borderRadius: '50%', background: '#CDEBB5' }} />
      <span aria-hidden="true" style={{ position: 'absolute', right: '-60px', bottom: '18px', width: '280px', height: '96px', borderRadius: '50%', background: '#BFE3A5' }} />
      <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34px', background: '#A9D58F', boxShadow: 'inset 0 4px 0 0 #95C97B' }} />

      <Plant crop="sunflower" left={6} bottom={16} />
      <Plant crop="tomato" left={44} bottom={10} />
      <Plant crop="strawberry" left={84} bottom={6} />
      <Plant crop="rose" left={width - 132} bottom={6} flip />
      <Plant crop="grapes" left={width - 92} bottom={12} flip />
      <Plant crop="apple" left={width - 52} bottom={16} flip />

      <span aria-hidden="true" style={{ position: 'absolute', left: `${cx - 34}px`, bottom: '8px', width: '68px', height: '10px', borderRadius: '50%', background: 'rgba(90,58,87,.22)' }} />
      {profile && <span style={{ position: 'absolute', left: `${cx - 51}px`, bottom: '10px' }}><Avatar look={profile.look} width={102} height={150} alive /></span>}

      <Float crop="tulip" left={cx + 22} top={8} size={28} d={0.8} />
      <Float crop="golden" left={cx + 58} top={36} size={28} d={0.2} />
      <Float crop="apple" left={cx + 84} top={74} d={0.6} />
      <Float crop="moon" left={cx + 112} top={118} size={24} d={1.2} />
      <Float crop="strawberry" left={cx - 96} top={58} d={0} />
      <Float crop="blueberry" left={cx - 84} top={98} size={26} d={0.4} />
      <Float crop="onion" left={cx - 140} top={104} size={24} d={1} />

      <Sparkle left={cx - 52} top={44} d={0.3} />
      <Sparkle left={cx + 58} top={38} d={0.9} />
      <Sparkle left={24} top={30} d={1.4} />

      <span class="on-scene-title" style={{ position: 'absolute', left: '14px', top: '8px', fontSize: '30px', lineHeight: '34px', fontWeight: 700 }}>Gardenville</span>
    </div>
  );
}
