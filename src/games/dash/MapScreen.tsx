// The world map (as the approved mockup): four islands on a calm sea with the level path (public/assets/dash_map.png),
// the level nodes (pink = cleared with its stars, butter = next up, grey = locked), a pin with your face, and the
// header: back to Games, the title, your lockets and hearts, and the circle's board (total stars).
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { loadScores, type ScoreRow } from '../scores';
import { asset, piecesOf, wordsOf, worldName } from './assets';
import type { Layout } from './Game';
import { LEVELS, levelName } from './levels';
import { BOARD, current, fmtTime, GAME_ID, type Save, totalLockets, totalStars, unlocked } from './progress';
import { Btn, BUTTER, Chip, CREAM, ICON, INK, PINK, PINK_D, PINK_L, Px, raised, ring, Sprite } from './ui';
import { themeHex } from '../../ui/theme';

// the level nodes on the map (the same list as games/dash/gen_dash_extra.py NODES)
const PAGE_NODES: [number, number][] = [[30, 128], [52, 116], [74, 132], [98, 118], [130, 118], [150, 134], [172, 122], [196, 114],
  [228, 112], [250, 126], [274, 116], [296, 112], [330, 122], [352, 136], [376, 126], [400, 116]];
// the map has two pages (decision 97): worlds 1-4, then 5-8 another 422 px along the same picture
const NODES: [number, number][] = [...PAGE_NODES, ...PAGE_NODES.map(([x, y]) => [x + 422, y] as [number, number])];

/** A pixel ellipse with a 2-px ink ring and a darker bottom (F face, S shade, K ink). */
function blob(w: number, h: number) {
  const W = w + 4, H = h + 4, cx = (W - 1) / 2, cy = (H - 1) / 2;
  const inE = (x: number, y: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  return Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (inE(x, y, w / 2, h / 2) ? (y > cy + h * 0.2 ? 'S' : 'F') : inE(x, y, w / 2 + 2, h / 2 + 2) ? 'K' : '.')).join(''));
}
const NODE = blob(12, 10), BOSS = blob(14, 12);
const STAR = ['..K..', '.KYK.', 'KYYYK', '.KYK.', 'K...K'];
const TIP = ['KPPPPPPPK', '.KPPPPPK.', '..KPPPK..', '...KPK...', '....K....'];
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

export function MapScreen({ L, save, onPlay, onExit }: { L: Layout; save: Save; onPlay: (idx: number) => void; onExit: () => void }) {
  const profile = useProfile();
  const [board, setBoard] = useState(false);
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null);
  const { vw, vh, s, pad } = L;
  const here = current(save);
  const [page, setPage] = useState(here >= 16 ? 1 : 0);
  const ox = Math.round((vw - 422) / 2) - page * 422, oy = Math.round((vh - 195) / 2);
  const tap = (i: number) => {
    if (!unlocked(save, i)) { play('bump'); setShake((o) => ({ i, n: (o?.n ?? 0) + 1 })); return; }
    onPlay(i);
  };
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#C7E3F7' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: `${vw}px`, height: `${vh}px`, transform: `scale(${s})`, transformOrigin: '0 0' }}>
        <img src={asset('dash_map.png')} alt="" draggable={false} style={{ position: 'absolute', left: `${ox}px`, top: `${oy}px`, width: '844px', height: '195px', imageRendering: 'pixelated' }} />
        {LEVELS.map((l, i) => {
          const [x, y] = NODES[i], boss = i % 4 === 3, open = unlocked(save, i), done = save.levels[l.id];
          if (Math.floor(i / 16) !== page) return null;
          const face = done ? PINK : open ? BUTTER : '#EFE8F0';
          const grid = boss ? BOSS : NODE, w = grid[0].length, h = grid.length;
          const label = `${worldName(l.world)} ${(i % 4) + 1}: ${levelName(l)}${done ? `, ${done.stars} of 3 stars, best ${fmtTime(done.time)}` : open ? '' : ', locked'}`;
          return (
            <button key={`${l.id}-${shake?.i === i ? shake.n : 0}`} type="button" class={`db-btn${shake?.i === i ? ' db-shake' : ''}`} aria-label={label} onClick={() => tap(i)}
              style={{ position: 'absolute', left: `${ox + x - Math.floor(w / 2)}px`, top: `${oy + y - Math.floor(h / 2)}px`, width: `${w}px`, height: `${h}px`, background: 'none', filter: 'drop-shadow(0 2px 0 rgba(58,34,48,.28))' }}>
              <Px grid={grid} colours={{ F: face, S: mix(face, themeHex('ink'), 0.15) }} style={{ position: 'absolute', left: 0, top: 0 }} />
              {boss
                ? <Px grid={ICON.cloud} colours={{ C: open ? '#D2C8E8' : '#B3A6CF' }} style={{ position: 'relative', top: '1px' }} />
                : <span class="db-t" style={{ position: 'relative', fontSize: '9px', top: '-1px', color: open ? INK : '#8A7488' }}>{(i % 4) + 1}</span>}
              {done && (
                <span style={{ position: 'absolute', left: '50%', top: `${h - 1}px`, transform: 'translateX(-50%)', display: 'flex', gap: '1px' }}>
                  {[0, 1, 2].map((k) => <Px key={k} grid={STAR} colours={{ Y: k < done.stars ? '#FFD86A' : '#E9DFEA' }} />)}
                </span>
              )}
            </button>
          );
        })}
        {/* the face pin over the level you're up to */}
        <div class="db-bob" aria-hidden="true" style={{ position: 'absolute', left: `${ox + NODES[here][0] - 13}px`, top: `${oy + NODES[here][1] - 7 - 34}px`, width: '26px', height: '33px', pointerEvents: 'none', filter: 'drop-shadow(0 2px 0 rgba(58,34,48,.3))' }}>
          <span style={{ position: 'absolute', left: '1px', top: '1px', width: '24px', height: '24px', borderRadius: '50%', background: PINK, boxShadow: `0 0 0 2px ${INK}` }} />
          <span style={{ position: 'absolute', left: '3px', top: '3px', width: '20px', height: '20px', borderRadius: '50%', overflow: 'hidden', background: PINK_L }}>
            {profile && <Avatar look={profile.look} width={20} height={20} viewBox="6 2 22 22" />}
          </span>
          <Px grid={TIP} colours={{ P: PINK }} style={{ position: 'absolute', left: '8px', top: '23px' }} />
        </div>

        {/* header */}
        <Btn label="Back to Games" onClick={onExit} style={{ position: 'absolute', left: `${pad.l}px`, top: `${pad.t}px`, width: '16px', height: '16px' }}><Px grid={ICON.back} /></Btn>
        <div style={{ position: 'absolute', left: 0, right: 0, top: `${pad.t}px`, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <Chip face={PINK} style={{ height: '16px', padding: '0 8px', boxShadow: `${raised()}, inset 0 -2px 0 0 ${PINK_D}` }}><h1 class="db-t" style={{ margin: 0, fontSize: '11px', lineHeight: '12px', letterSpacing: '.6px' }}>Star Dash</h1></Chip>
        </div>
        {/* the two pages of the map (decision 97): worlds 1-4 and 5-8, always both a tap away */}
        <div role="tablist" aria-label="Map pages" style={{ position: 'absolute', left: 0, right: 0, top: `${pad.t + 22}px`, display: 'flex', justifyContent: 'center', gap: '6px', pointerEvents: 'none' }}>
          {([0, 1] as const).map((p) => (
            <button key={p} type="button" role="tab" aria-selected={page === p} onClick={() => { if (page !== p) { play('tap'); setPage(p); } }}
              style={{ pointerEvents: 'auto', height: '14px', padding: '0 7px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '9px', lineHeight: '14px', fontWeight: 700, color: INK, cursor: 'pointer', background: page === p ? PINK : CREAM, boxShadow: page === p ? `${ring()}, inset 0 -2px 0 0 ${PINK_D}` : ring() }}>
              {p === 0 ? 'Worlds 1–4' : 'Worlds 5–8'}
            </button>
          ))}
        </div>
        <div style={{ position: 'absolute', right: `${pad.r}px`, top: `${pad.t}px`, display: 'flex', gap: '8px' }}>
          <Chip label={`${totalLockets(save)} ${wordsOf(LEVELS[here].world).lockets}`} style={{ height: '16px', paddingLeft: '0' }}><Sprite name={piecesOf(LEVELS[here].world).locket} /><span class="db-t" style={{ fontSize: '10px' }}>{totalLockets(save)}</span></Chip>
          <Chip label={`${save.hearts} ${wordsOf(LEVELS[here].world).hearts}`} style={{ height: '16px' }}><Sprite name={piecesOf(LEVELS[here].world).heart} /><span class="db-t" style={{ fontSize: '10px' }}>×{save.hearts}</span></Chip>
          <Btn label="Leaderboard" onClick={() => { play('tap'); setBoard(true); }} style={{ width: '16px', height: '16px', background: BUTTER }}><Px grid={ICON.trophy} /></Btn>
        </div>
        {board && <Board save={save} vh={vh} onClose={() => setBoard(false)} />}
      </div>
    </div>
  );
}

/** The circle's board: everyone's total stars, with faces. */
function Board({ save, vh, onClose }: { save: Save; vh: number; onClose: () => void }) {
  const cloud = useCloud(), profile = useProfile();
  const [rows, setRows] = useState<ScoreRow[] | null | 'offline' | undefined>(undefined);
  useEffect(() => {
    if (!cloud.circle) return;
    let gone = false;
    loadScores(GAME_ID, BOARD).then((r) => { if (!gone) setRows(r); }).catch(() => { if (!gone) setRows('offline'); });
    return () => { gone = true; };
  }, [cloud.circle]);
  const mine = totalStars(save);
  const note = (t: string) => <span class="db-t" style={{ whiteSpace: 'normal', fontWeight: 600, color: 'var(--ink-2)', lineHeight: '11px', textTransform: 'none' }}>{t}</span>;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(90,58,87,.45)' }} onClick={onClose}>
      <div class="db-in" role="dialog" aria-label="Leaderboard" onClick={(e) => e.stopPropagation()}
        style={{ width: '170px', maxHeight: `${vh - 40}px`, display: 'flex', flexDirection: 'column', gap: '6px', padding: '9px 10px 10px', background: CREAM, boxShadow: raised(3) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Px grid={ICON.trophy} />
          <h2 class="db-t" style={{ margin: 0, flex: '1 1 auto', fontSize: '11px' }}>Circle stars</h2>
          <Btn label="Close" onClick={onClose} style={{ width: '14px', height: '14px' }}><span class="db-t">×</span></Btn>
        </div>
        {note(`Your stars: ${mine} of ${LEVELS.length * 3}`)}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', overflowY: 'auto', scrollbarWidth: 'none', padding: '2px' }}>
          {!cloud.circle ? note('Join your circle to compare stars with your friends.')
            : rows === undefined ? note('Loading…')
            : rows === 'offline' ? note('Can’t reach the circle right now.')
            : rows === null ? note('The leaderboard needs a server update (009_game_scores.sql).')
            : rows.length === 0 ? note('No stars yet. Be the first!')
            : rows.slice(0, 8).map((r, i) => {
              const me = r.member.user_id === cloud.me, look = me && profile ? profile.look : r.member.look;
              return (
                <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '2px 4px', background: me ? PINK_L : '#FFFFFF', boxShadow: ring(INK, 1) }}>
                  <span class="db-t" style={{ width: '8px' }}>{i + 1}</span>
                  <span style={{ width: '14px', height: '14px', overflow: 'hidden', background: '#FFF3E8', boxShadow: ring(INK, 1), flex: 'none' }}><Avatar look={look} width={14} height={14} viewBox="6 2 22 22" /></span>
                  <span class="db-t" style={{ flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', textTransform: 'none' }}>{me ? 'You' : r.member.name}</span>
                  <Px grid={STAR} /><span class="db-t">{r.score}</span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
