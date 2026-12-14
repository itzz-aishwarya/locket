// Solo: turn two cards over; a pair stays up with a sparkle, otherwise both turn back. Fewest moves (and time) wins stars;
// the best per board size goes to the circle's scores (src/games/scores.ts).
import type { PictureSet } from './pictures';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { PixelIcon } from '../../ui/icons';
import { G, Header, Stars } from '../../ui/wrap/Wrap';
import { myBest, submitScore } from '../scores';
import { Card, FLIP_MS, picName } from './Card';
import { Chip, DIM, INK, note, TINT } from './bits';
import { clock, deal, scoreId, SIZES, type SizeId, starsFor } from './engine';
import { Grid } from './Grid';

const MISS_MS = 800;

export function Solo({ size, set, onBack, onBoard }: { size: SizeId; set: PictureSet; onBack: () => void; onBoard: () => void }) {
  const cloud = useCloud();
  const faces = useMemo(() => new Map(cloud.members.map((m) => [m.user_id, m])), [cloud.members]);
  const [game, setGame] = useState(0);
  const deck = useMemo(() => deal(size, set === 'faces' ? cloud.members.map((m) => m.user_id) : [], set), [game]);
  const [up, setUp] = useState<number[]>([]);
  const [found, setFound] = useState<boolean[]>(() => Array(size).fill(false));
  const [moves, setMoves] = useState(0);
  const [startAt, setStartAt] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState<{ best: boolean; prev?: number } | null>(null);
  const { cols, rows, name } = SIZES[size];
  const pairs = size / 2, got = found.filter(Boolean).length / 2;

  useEffect(() => { // the clock
    if (!startAt || endAt) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [startAt, endAt]);
  useEffect(() => { // a missed pair turns back
    if (up.length < 2) return;
    const t = setTimeout(() => setUp([]), MISS_MS);
    return () => clearTimeout(t);
  }, [up]);

  const restart = () => { setGame((g) => g + 1); setUp([]); setFound(Array(size).fill(false)); setMoves(0); setStartAt(0); setEndAt(0); setResult(null); };
  const tap = (i: number) => {
    if (endAt || found[i] || up.includes(i) || up.length >= 2) return;
    play('tap');
    if (!startAt) { setStartAt(Date.now()); setNow(Date.now()); }
    if (up.length === 0) { setUp([i]); return; }
    const a = up[0], m = moves + 1;
    setMoves(m);
    if (deck[a] !== deck[i]) { setUp([a, i]); return; }
    const f = found.map((v, k) => v || k === a || k === i);
    setFound(f); setUp([]);
    setTimeout(() => play('coins'), FLIP_MS);
    if (f.every(Boolean)) {
      const end = Date.now(), prev = myBest(scoreId(size), 'all');
      setEndAt(end); setNow(end);
      const best = submitScore(scoreId(size), 'all', m, true);
      setTimeout(() => { play('win'); setResult({ best, prev }); }, FLIP_MS + 900);
    }
  };

  const elapsed = startAt ? (endAt || now) - startAt : 0;
  const best = myBest(scoreId(size), 'all');
  const stars = starsFor(size, moves);
  return (
    <>
      <Header title={`${name} · ${cols} × ${rows}`} sub={best === undefined ? `${pairs} pairs · no best yet` : `${pairs} pairs · best ${best} moves`} onBack={onBack} backLabel="Back to Memory Locket"
        right={<button type="button" class="px-icon-btn" aria-label="New game" onClick={restart} style={{ width: '44px', height: '44px' }}><PixelIcon grid={G.restart} colours={{ X: INK }} px={4} /></button>} />
      <div style={{ flex: 'none', display: 'flex', gap: '12px', padding: '4px 24px 18px' }}>
        <Chip label="Moves" value={moves} />
        <Chip label="Time" value={clock(elapsed)} bg="#FFE6A1" />
        <Chip label="Pairs" value={`${got}/${pairs}`} bg="var(--pink-light)" />
      </div>
      <Grid cols={cols} rows={rows}>
        {(w, h) => deck.map((pic, i) => {
          const open = found[i] || up.includes(i);
          return <Card key={`${game}-${i}`} pic={pic} up={open} w={w} h={h} faces={faces} tint={found[i] ? TINT.solo : undefined}
            label={open ? `Card ${i + 1}: ${picName(pic, faces)}${found[i] ? ', found' : ''}` : `Card ${i + 1}, face down`}
            onTap={!open && !endAt && up.length < 2 ? () => tap(i) : undefined} />;
        })}
      </Grid>
      <p style={{ ...note, flex: 'none', margin: '12px 24px 0', textAlign: 'center' }}>
        {moves === 0 ? 'Tap a card to turn it over, then find its pair.' : `${pairs - got} pairs to go · ${stars === 3 ? 'on track for 3 stars' : stars === 2 ? '2 stars so far' : 'keep going!'}`}
      </p>

      {result && (
        <>
          <div class="lk-dim" style={DIM} />
          <div class="lk-sheet" role="dialog" aria-label="All pairs found" style={{ alignItems: 'center', textAlign: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '24px', lineHeight: '28px' }}>All pairs found!</h2>
            <Stars n={stars} px={6} gap={8} />
            <div style={{ display: 'flex', gap: '12px', width: '100%', padding: '6px 8px', boxSizing: 'border-box' }}>
              <Chip label="Moves" value={moves} />
              <Chip label="Time" value={clock(elapsed)} bg="#FFE6A1" />
            </div>
            <b style={{ fontSize: '16px', lineHeight: '20px' }}>
              {result.best ? (result.prev === undefined ? 'Your first best on this board!' : `New best! (was ${result.prev} moves)`) : `Your best is ${result.prev} moves.`}
            </b>
            <span style={note}>{starsFor(size, moves) < 3 ? `3 stars at ${Math.round(pairs * 1.5)} moves or fewer.` : 'A perfect memory!'}</span>
            <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
              <button type="button" class="px-btn" onClick={onBoard} style={{ flex: '1 1 0', height: '52px', fontSize: '17px' }}>Leaderboard</button>
              <button type="button" class="px-btn pink" onClick={restart} style={{ flex: '1 1 0', height: '52px', fontSize: '17px' }}>Play again</button>
            </div>
            <button type="button" class="px-btn" onClick={onBack} style={{ width: '100%', height: '48px', fontSize: '16px' }}>Back to the menu</button>
          </div>
        </>
      )}
    </>
  );
}
