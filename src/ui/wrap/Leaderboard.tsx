import { isBoy } from '../theme';
// Wrap It Up!'s leaderboard (decision 77): the circle by total stars (and levels finished), or by Daily gifts won this
// week (fewest moves each day wins it).
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { useCloud } from '../../state/cloud';
import { weekKey } from '../../state/game';
import { dailyWins, type StarRow, starsBoard, submitProgress, type WinRow } from '../../wrap/cloud';
import { levelsDone, totalStars } from '../../wrap/engine';
import { Loader } from '../icons';
import { Header, Stars } from './Wrap';

const R2 = 'var(--ring-2)';
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const MEDAL = ['#FFD86A', '#DCDCE6', '#E8B48A'];

export function Leaderboard({ onBack }: { onBack: () => void }) {
  const cloud = useCloud();
  const [tab, setTab] = useState<'stars' | 'daily'>('stars');
  const [stars, setStars] = useState<StarRow[] | null | undefined>(undefined);
  const [wins, setWins] = useState<WinRow[] | null | undefined>(undefined);
  useEffect(() => {
    if (!cloud.circle) return;
    void submitProgress(totalStars(), levelsDone()).then(starsBoard).then(setStars); // my latest first, then the board
    void dailyWins(weekKey()).then(setWins);
  }, [cloud.circle]);

  const rows = tab === 'stars' ? stars : wins;
  return (
    <>
      <Header title="Leaderboard" sub="Your circle" onBack={onBack} backLabel="Back to the game" />
      <div role="tablist" aria-label="Leaderboard" style={{ flex: 'none', display: 'flex', gap: '8px', margin: '8px 20px 16px' }}>
        {([['stars', 'Stars'], ['daily', isBoy() ? 'Daily crates' : 'Daily gifts']] as const).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ flex: '1 1 0', height: '44px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '17px', fontWeight: 700, color: 'var(--ink)', background: tab === k ? 'var(--pink)' : 'var(--cream)', boxShadow: 'var(--ring-4)', cursor: 'pointer' }}>{t}</button>
        ))}
      </div>
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={note}>{tab === 'stars' ? 'All the stars you’ve earned across every world.' : 'Who wrapped each day’s gift in the fewest moves, this week.'}</span>
        {!cloud.circle ? <span style={note}>Join your circle to see the leaderboard.</span>
          : rows === undefined ? <Loader label="Loading the leaderboard…" />
          : rows === null ? <span style={note}>The leaderboard needs a server update ({tab === 'stars' ? '006_wrap_board.sql' : '004_wrap.sql'}).</span>
          : rows.length === 0 ? <span style={note}>{tab === 'stars' ? 'No one has finished a level yet.' : 'No Daily gifts wrapped this week yet. Be the first!'}</span>
          : rows.map((r, i) => {
            const me = r.member.user_id === cloud.me;
            return (
              <div key={r.member.user_id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: me ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
                <span style={{ width: '30px', height: '30px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: MEDAL[i] ?? 'transparent', boxShadow: i < 3 ? R2 : 'none', fontSize: '17px', fontWeight: 700 }}>{i + 1}</span>
                <span aria-hidden="true" style={{ width: '40px', height: '40px', flex: 'none', overflow: 'hidden', background: '#FFF3E8', boxShadow: R2 }}><Avatar look={r.member.look} width={40} height={40} viewBox="6 2 22 22" /></span>
                <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <b style={{ fontSize: '16px', lineHeight: '20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{me ? 'You' : r.member.name}</b>
                  <span style={note}>{'stars' in r ? `${r.levels} level${r.levels === 1 ? '' : 's'} finished` : `played ${r.played} day${r.played === 1 ? '' : 's'}`}</span>
                </span>
                {'stars' in r
                  ? <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '18px', fontWeight: 700 }}><Stars n={1} px={2} gap={0} />{r.stars}</span>
                  : <b style={{ fontSize: '16px' }}>{r.wins} win{r.wins === 1 ? '' : 's'}</b>}
              </div>
            );
          })}
      </div>
    </>
  );
}
