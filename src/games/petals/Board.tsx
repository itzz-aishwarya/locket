// Catch the Petals' leaderboard: the circle's best scores this week, or of all time (009_game_scores.sql).
// Without a circle it says so and shows your own bests; without the server table it asks for the update.
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { Loader } from '../../ui/icons';
import { Header } from '../../ui/wrap/Wrap';
import { loadScores, myBest, type ScoreRow, thisWeek } from '../scores';

const NOTE = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const MEDAL = ['#FFD86A', '#DCDCE6', '#E8B48A'];
type Tab = 'week' | 'all';

export function Board({ onBack }: { onBack: () => void }) {
  const cloud = useCloud(), profile = useProfile();
  const [tab, setTab] = useState<Tab>('week');
  const [rows, setRows] = useState<Partial<Record<Tab, ScoreRow[] | null>>>({});
  const period = tab === 'week' ? thisWeek() : 'all';
  useEffect(() => {
    if (!cloud.circle || rows[tab] !== undefined) return;
    let gone = false;
    void loadScores('petals', period).then((r) => { if (!gone) setRows((o) => ({ ...o, [tab]: r })); });
    return () => { gone = true; };
  }, [cloud.circle, tab]);

  const list = rows[tab], mine = myBest('petals', period);
  return (
    <>
      <Header title="Leaderboard" sub="Catch the Petals · your circle" onBack={onBack} backLabel="Back to the game" />
      <div role="tablist" aria-label="Leaderboard" style={{ flex: 'none', display: 'flex', gap: '8px', margin: '8px 20px 16px' }}>
        {([['week', 'This week'], ['all', 'All time']] as const).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ flex: '1 1 0', height: '44px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '17px', fontWeight: 700, color: 'var(--ink)', background: tab === k ? 'var(--pink)' : 'var(--cream)', boxShadow: 'var(--ring-4)', cursor: 'pointer' }}>{t}</button>
        ))}
      </div>
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={NOTE}>{tab === 'week' ? 'Everyone’s best round since Monday.' : 'Everyone’s best round ever.'} Your best: {mine ?? 'not played yet'}.</span>
        {!cloud.circle ? <span style={NOTE}>Join your circle to see how your friends are doing.</span>
          : list === undefined ? <Loader label="Loading the leaderboard…" />
          : list === null ? <span style={NOTE}>The leaderboard needs a server update (009_game_scores.sql).</span>
          : list.length === 0 ? <span style={NOTE}>No scores yet{tab === 'week' ? ' this week' : ''}. Be the first!</span>
          : list.map((r, i) => {
            const me = r.member.user_id === cloud.me;
            const look = me && profile ? profile.look : r.member.look;
            return (
              <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: me ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
                <span style={{ width: '30px', height: '30px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: MEDAL[i] ?? 'transparent', boxShadow: i < 3 ? 'var(--ring-2)' : 'none', fontSize: '17px', fontWeight: 700 }}>{i + 1}</span>
                <span aria-hidden="true" style={{ width: '40px', height: '40px', flex: 'none', overflow: 'hidden', background: '#FFF3E8', boxShadow: 'var(--ring-2)' }}><Avatar look={look} width={40} height={40} viewBox="6 2 22 22" /></span>
                <b style={{ flex: '1 1 auto', minWidth: 0, fontSize: '16px', lineHeight: '20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{me ? 'You' : r.member.name}</b>
                <b style={{ fontSize: '20px', lineHeight: '24px' }}>{r.score}</b>
              </div>
            );
          })}
      </div>
    </>
  );
}
