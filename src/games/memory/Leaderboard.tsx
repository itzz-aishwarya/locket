import { gameName } from './pictures';
// The circle's Memory Locket board: everyone's fewest moves on each board size.
import { useEffect, useState } from 'preact/hooks';
import { supabase } from '../../lib/supabase';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { Loader } from '../../ui/icons';
import { Stars } from '../../ui/wrap/Wrap';
import { loadScores, myBest, type ScoreRow } from '../scores';
import { Face, note, R2 } from './bits';
import { scoreId, SIZE_IDS, SIZES, type SizeId, starsFor } from './engine';

export function Leaderboard({ start = 16, onClose }: { start?: SizeId; onClose: () => void }) {
  const cloud = useCloud(), profile = useProfile();
  const [size, setSize] = useState<SizeId>(start);
  const [rows, setRows] = useState<ScoreRow[] | null | undefined>(undefined);
  const online = !!supabase && !!cloud.circle;
  useEffect(() => {
    if (!online) return;
    let live = true;
    setRows(undefined);
    loadScores(scoreId(size), 'all', true).then((r) => { if (live) setRows(r); }, () => { if (live) setRows(null); });
    return () => { live = false; };
  }, [size, online]);
  const mine = myBest(scoreId(size), 'all');
  // my best from this phone counts even before the server has it
  const list = online && rows ? (rows.some((r) => r.member.user_id === cloud.me) || mine === undefined || !profile ? rows
    : [...rows, { member: { user_id: cloud.me ?? 'me', name: profile.name, look: profile.look, joined_at: '' }, score: mine }].sort((a, b) => a.score - b.score)) : [];

  return (
    <>
      <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} onClick={onClose} />
      <div class="lk-sheet" role="dialog" aria-label={`${gameName()} leaderboard`}>
        <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>Circle leaderboard</h2>
        <span style={note}>Fewest moves to find every pair.</span>
        <div role="tablist" aria-label="Board size" style={{ display: 'flex', gap: '8px', padding: '4px' }}>
          {SIZE_IDS.map((s) => (
            <button key={s} type="button" role="tab" aria-selected={size === s} onClick={() => setSize(s)}
              style={{ flex: '1 1 0', height: '44px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '15px', fontWeight: 700, color: 'var(--ink)', background: size === s ? 'var(--pink)' : 'var(--cream)', boxShadow: 'var(--ring-4)', cursor: 'pointer' }}>
              {SIZES[s].cols} × {SIZES[s].rows}
            </button>
          ))}
        </div>
        <div style={{ minHeight: '160px', maxHeight: '340px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', padding: '4px' }}>
          {!online ? (
            <p style={{ ...note, margin: 'auto', textAlign: 'center' }}>You're offline or not in a circle yet, so only your own best shows here.<br /><b style={{ fontSize: '16px', color: 'var(--ink)' }}>{mine === undefined ? 'No best yet on this board.' : `Your best: ${mine} moves`}</b></p>
          ) : rows === undefined ? <Loader label="Loading scores…" />
            : rows === null ? <p style={{ ...note, margin: 'auto', textAlign: 'center' }}>The circle's scores need a server update (009_game_scores.sql). Your best is kept on this phone{mine === undefined ? '.' : `: ${mine} moves.`}</p>
              : list.length === 0 ? <p style={{ ...note, margin: 'auto', textAlign: 'center' }}>No scores on this board yet. Be the first!</p>
                : list.map((r, i) => (
                  <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 12px', background: r.member.user_id === cloud.me ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
                    <b style={{ width: '22px', fontSize: '17px' }}>{i + 1}</b>
                    <Face look={r.member.look} size={40} />
                    <b style={{ flex: '1 1 auto', fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.member.user_id === cloud.me ? 'You' : r.member.name}</b>
                    <Stars n={starsFor(size, r.score)} px={2} gap={1} />
                    <span style={{ padding: '2px 8px', background: '#FFE6A1', boxShadow: R2, fontSize: '14px', fontWeight: 700 }}>{r.score} moves</span>
                  </div>
                ))}
        </div>
        <button type="button" class="px-btn" onClick={onClose} style={{ width: '100%', height: '48px', fontSize: '16px' }}>Close</button>
      </div>
    </>
  );
}
