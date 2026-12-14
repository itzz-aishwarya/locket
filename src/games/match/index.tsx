// Pastel Match: a cozy match-3 of pastel sweets. The menu has the Daily (one board a day, the same for the whole circle,
// 20 moves, highest score wins) and Free play (a new board each game, 20 moves, beat your best), how to play, and the
// circle's leaderboard. The rules are in engine.ts, the sweets in art.tsx, playing in play.tsx.
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { type Member, useCloud } from '../../state/cloud';
import { ICONS, Loader, PixelIcon } from '../../ui/icons';
import { G, Header, Stars } from '../../ui/wrap/Wrap';
import { loadScores, myBest, type ScoreRow, today } from '../scores';
import { Sweet, sweets } from './art';
import { isBoy } from '../../ui/theme';
import { MOVES, STAR_AT } from './engine';
import { goalText, levelName, LEVELS, worlds } from './levels';
import { cleared, current, loadSave, starsOf, totalStars, unlocked } from './progress';
import { MatchStyles, type Mode, periodOf, Play } from './play';

export { Poster } from './poster';
export const META = { id: 'match', name: 'Pastel Match', boyName: 'Gem Blast', tagline: 'Swap sweets to make rows of three', boyTagline: 'Swap gems to blast rows of three' };

const INK = 'var(--ink)';
const R2 = 'var(--ring-2)';
const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
const card = { background: 'var(--cream)', boxShadow: RAISED, padding: '14px', boxSizing: 'border-box' } as const;
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const MEDAL = ['#FFD86A', '#DCDCE6', '#E8B48A'];
const trophy = <PixelIcon grid={G.trophy} colours={{ X: INK, Y: '#FFD86A', C: 'var(--cream)' }} px={4} />;

const Face = ({ look, size }: { look?: Member['look']; size: number }) => (
  <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: R2 }}>{look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}</span>
);

type View = { v: 'menu' } | { v: 'play'; mode: Mode } | { v: 'board'; tab: 'daily' | 'all'; from?: Mode };
const SWEET_NAMES = () => sweets().map((a) => a.name);
const W = isBoy() ? 'gem' : 'sweet';

/** The game, full screen; Back returns to the Games tab. */
export function Game({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>({ v: 'menu' });
  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <MatchStyles />
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
        {view.v === 'menu' && <Menu onExit={onExit} onPlay={(mode) => setView({ v: 'play', mode })} onBoard={() => setView({ v: 'board', tab: 'daily' })} />}
        {view.v === 'play' && (
          <Play key={periodOf(view.mode)} mode={view.mode} onBack={() => setView({ v: 'menu' })}
            onBoard={() => setView({ v: 'board', tab: view.mode.kind === 'daily' ? 'daily' : 'all' })}
            onNext={(id) => setView({ v: 'play', mode: { kind: 'level', id } })} />
        )}
        {view.v === 'board' && <Leaderboard tab={view.tab} onTab={(tab) => setView({ ...view, tab })} onBack={() => setView({ v: 'menu' })} />}
      </div>
    </div>
  );
}

// ---------- the menu ----------
function Menu({ onExit, onPlay, onBoard }: { onExit: () => void; onPlay: (m: Mode) => void; onBoard: () => void }) {
  const cloud = useCloud();
  const day = today();
  const daily = myBest('match', day), free = myBest('match', 'all');
  const [rows, setRows] = useState<ScoreRow[] | null | undefined>(undefined);
  useEffect(() => { if (cloud.circle) void loadScores('match', day).then(setRows); }, [cloud.circle, day]);
  const top = rows?.slice(0, 3);

  return (
    <>
      <Header title={isBoy() ? META.boyName : META.name} sub={isBoy() ? META.boyTagline : META.tagline} onBack={onExit} backLabel="Back to Games"
        right={<button type="button" class="px-icon-btn" aria-label="Leaderboard" onClick={onBoard} style={{ width: '44px', height: '44px', background: '#FFE6A1' }}>{trophy}</button>} />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '8px 20px 20px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {/* the six sweets, bobbing */}
        <div aria-hidden="true" style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', padding: '4px 6px 0' }}>
          {[0, 1, 2, 3, 4, 5].map((k) => <span key={k} class="lk-bob" style={{ animationDelay: `${k * 0.4}s` }}><Sweet k={k} size={48} /></span>)}
        </div>

        <LevelMap onPlay={(id) => onPlay({ kind: 'level', id })} />

        <div style={{ ...card, flex: 'none', background: 'linear-gradient(var(--pink-light) 0 52px, var(--cream) 52px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>{isBoy() ? 'Daily gems' : 'Daily sweets'}</h2>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-2)' }}>{MOVES} moves</span>
          </div>
          <p style={{ ...note, margin: 0 }}>One board a day, the same for the whole circle. Highest score wins. A new board at midnight.</p>
          <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column' }}>
            {!cloud.circle ? null
              : rows === undefined ? <Loader label="Loading today's scores…" />
              : rows === null ? <span style={note}>The circle's scores need a server update (009_game_scores.sql). Your best is saved on this phone.</span>
              : !top?.length ? <span style={note}>No one has played today's board yet. Be the first!</span>
              : top.map((r, i) => {
                const me = r.member.user_id === cloud.me;
                return (
                  <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 8px', background: me ? 'var(--pink-light)' : 'transparent' }}>
                    <b style={{ width: '16px', fontSize: '16px' }}>{i + 1}</b>
                    <Face look={r.member.look} size={30} />
                    <span style={{ flex: '1 1 auto', minWidth: 0, fontSize: '15px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{me ? 'You' : r.member.name}</span>
                    <span style={{ fontSize: '15px', fontWeight: 700 }}>{r.score}</span>
                  </div>
                );
              })}
          </div>
          <button type="button" class="px-btn pink" onClick={() => onPlay({ kind: 'daily', day })} style={{ width: '100%', height: '52px', marginTop: '14px', fontSize: '20px' }}>
            {daily === undefined ? 'Play today' : `Play again · best ${daily}`}
          </button>
        </div>

        <div style={{ ...card, flex: 'none', background: 'linear-gradient(#D7F1E2 0 52px, var(--cream) 52px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>Free play</h2>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-2)' }}>{free === undefined ? 'no best yet' : `best ${free}`}</span>
          </div>
          <p style={{ ...note, margin: 0 }}>A new board every game, {MOVES} moves. Beat your best and climb the circle's all-time board.</p>
          <button type="button" class="px-btn" onClick={() => onPlay({ kind: 'play' })} style={{ width: '100%', height: '48px', marginTop: '14px', fontSize: '18px', background: '#D7F1E2' }}>Play</button>
        </div>

        <div style={{ ...card, flex: 'none' }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '18px', lineHeight: '22px' }}>How to play</h2>
          {[
            { art: <span style={{ display: 'flex' }}><Sweet k={1} size={24} /><Sweet k={1} size={24} /><Sweet k={1} size={24} /></span>, text: 'Swipe a sweet into its neighbour’s place (or tap one, then the other) to make a row of 3.' },
            { art: <Sweet k={2} sp="stripe" size={36} />, text: '`Match 4 for a striped ${W}: when it pops, it clears its whole row.`' },
            { art: <Sweet k={0} sp="rainbow" size={36} />, text: `Match 5 for a ${isBoy() ? 'prism' : 'rainbow sweet'}: swap it with any ${W} to clear all of that kind.` },
            { art: <b style={{ fontSize: '18px' }}>×2</b>, text: `${isBoy() ? 'Gems' : 'Sweets'} falling into new matches score more each time. Stars at ${STAR_AT.join(', ')}.` },
          ].map((h, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: i ? '10px' : 0 }}>
              <span style={{ width: '76px', flex: 'none', display: 'flex', justifyContent: 'center' }}>{h.art}</span>
              <span style={{ ...note, color: 'var(--ink)' }}>{h.text}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ---------- the circle's leaderboard ----------
function Leaderboard({ tab, onTab, onBack }: { tab: 'daily' | 'all'; onTab: (t: 'daily' | 'all') => void; onBack: () => void }) {
  const cloud = useCloud();
  const period = tab === 'daily' ? today() : 'all';
  const [rows, setRows] = useState<ScoreRow[] | null | undefined>(undefined);
  useEffect(() => {
    setRows(undefined);
    if (cloud.circle) void loadScores('match', period).then(setRows);
  }, [cloud.circle, period]);
  const mine = myBest('match', period);

  return (
    <>
      <Header title="Leaderboard" sub="Your circle" onBack={onBack} backLabel={`Back to ${isBoy() ? META.boyName : META.name}`} />
      <div role="tablist" aria-label="Leaderboard" style={{ flex: 'none', display: 'flex', gap: '8px', margin: '8px 20px 16px' }}>
        {([['daily', 'Today'], ['all', 'All time']] as const).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => onTab(k)} style={{ flex: '1 1 0', height: '44px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '17px', fontWeight: 700, color: 'var(--ink)', background: tab === k ? 'var(--pink)' : 'var(--cream)', boxShadow: 'var(--ring-4)', cursor: 'pointer' }}>{t}</button>
        ))}
      </div>
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={note}>{tab === 'daily' ? 'Highest score on today’s Daily board.' : 'Best Free play scores, all time.'} Your best: {mine ?? 'not played yet'}.</span>
        {!cloud.circle ? <span style={note}>Join your circle to see everyone’s scores.</span>
          : rows === undefined ? <Loader label="Loading the leaderboard…" />
          : rows === null ? <span style={note}>The leaderboard needs a server update (009_game_scores.sql). Your best is saved on this phone.</span>
          : rows.length === 0 ? <span style={note}>{tab === 'daily' ? 'No one has played today’s board yet. Be the first!' : 'No scores yet. Be the first!'}</span>
          : rows.map((r, i) => {
            const me = r.member.user_id === cloud.me;
            return (
              <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: me ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
                <span style={{ width: '30px', height: '30px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: MEDAL[i] ?? 'transparent', boxShadow: i < 3 ? R2 : 'none', fontSize: '17px', fontWeight: 700 }}>{i + 1}</span>
                <Face look={r.member.look} size={40} />
                <b style={{ flex: '1 1 auto', minWidth: 0, fontSize: '16px', lineHeight: '20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{me ? 'You' : r.member.name}</b>
                <b style={{ fontSize: '18px' }}>{r.score}</b>
              </div>
            );
          })}
      </div>
    </>
  );
}

// ---------- the level map: 4 worlds × 5 levels, each with its goal and your stars ----------
function LevelMap({ onPlay }: { onPlay: (id: string) => void }) {
  const save = loadSave();
  const cur = current(save);
  const total = totalStars(save);
  return (
    <div style={{ ...card, flex: 'none', padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '14px 14px 10px', background: 'var(--pink-light)' }}>
        <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px' }}>Levels</h2>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: 'var(--ink-2)' }}>{total} of {LEVELS.length * 3} <Stars n={1} px={2} gap={0} /></span>
      </div>
      {worlds().map((w) => {
        const levels = LEVELS.filter((l) => l.world === w.n);
        const open = unlocked(save, LEVELS.indexOf(levels[0]));
        return (
          <div key={w.n} style={{ padding: '10px 14px 12px', borderTop: '2px solid var(--shade)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ padding: '1px 8px', background: w.colour, boxShadow: 'var(--ring-2)', fontSize: '13px', fontWeight: 700 }}>World {w.n}</span>
              <b style={{ fontSize: '15px' }}>{w.name}</b>
              {!open && <PixelIcon {...ICONS.lock} px={2} />}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              {levels.map((l) => {
                const i = LEVELS.indexOf(l), ok = unlocked(save, i), st = starsOf(save, l.id), isCur = i === cur;
                const label = `Level ${l.id}, ${levelName(l)}: ${goalText(l.goal, SWEET_NAMES())} in ${l.moves} moves${ok ? `, ${st} stars` : ', locked'}`;
                return ok ? (
                  <button key={l.id} type="button" aria-label={label} title={goalText(l.goal, SWEET_NAMES())} onClick={() => onPlay(l.id)}
                    style={{ width: '58px', height: '64px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: 0, border: 0, borderRadius: 0, fontFamily: 'inherit', color: 'var(--ink)', background: isCur ? 'var(--pink)' : cleared(save, l.id) ? 'var(--cream)' : 'var(--cream-2)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)', cursor: 'pointer' }}>
                    <b style={{ fontSize: '20px', lineHeight: '22px' }}>{l.n}</b><Stars n={st} px={2} gap={1} />
                  </button>
                ) : (
                  <span key={l.id} role="img" aria-label={label} style={{ width: '58px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--shade-4)', boxShadow: 'var(--ring-2)' }}><PixelIcon {...ICONS.lock} px={3} /></span>
                );
              })}
            </div>
          </div>
        );
      })}
      <p style={{ ...note, margin: 0, padding: '0 14px 14px' }}>Each level has its own goal. Finish one to open the next; stars come from the moves you have left.</p>
    </div>
  );
}
