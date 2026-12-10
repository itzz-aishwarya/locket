// Wrap It Up! cards in Chat: a challenge ("Beat my 34 moves on 1-8"; Try it plays that level, and the result goes back
// to the same chat) or a race invite (Join race opens the race's lobby; old invites say the race has ended).
import { levelById, readChallenge } from '../../wrap/engine';
import { readInvite } from '../../wrap/race';
import { openWrap } from '../../wrap/nav';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;

export const isGameCard = (text: string) => !!(readChallenge(text) || readInvite(text));

/** Null when the message isn't a challenge or a race invite (the chat shows it as text). */
export function ChallengeCard({ text, msg, mine, from, thread }: { text: string; msg: number; mine: boolean; from: string; thread: string }) {
  const inv = readInvite(text), lv = inv && levelById(inv.level);
  if (inv && lv) return (
    <div style={{ width: '240px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
      <div style={{ height: '64px', overflow: 'hidden', background: '#FCDCE6' }}>
        <img src={asset('wrap_poster.png')} alt="" style={{ display: 'block', width: '240px', marginTop: '-34px', imageRendering: 'pixelated' }} />
      </div>
      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <b style={{ fontSize: '16px', lineHeight: '20px' }}>{mine ? 'Your race' : `${from}'s race`} · {lv.name}</b>
        <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>Wrap It Up! live race · {lv.id}</span>
        <button type="button" class="px-btn pink" onClick={() => openWrap({ race: { room: inv.room, level: inv.level } })} style={{ height: '40px', fontSize: '16px' }}>{mine ? 'Back to the race' : 'Join race'}</button>
      </div>
    </div>
  );
  const ch = readChallenge(text);
  if (!ch) return null;
  return (
    <div style={{ width: '240px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
      <div style={{ height: '64px', overflow: 'hidden', background: '#FCDCE6' }}>
        <img src={asset('wrap_poster.png')} alt="" style={{ display: 'block', width: '240px', marginTop: '-34px', imageRendering: 'pixelated' }} />
      </div>
      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <b style={{ fontSize: '16px', lineHeight: '20px' }}>Beat {mine ? 'my' : `${from}'s`} {ch.moves} moves</b>
        <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>Wrap It Up! · {ch.level.id} · {ch.level.name}</span>
        {!mine && (
          <button type="button" class="px-btn pink" onClick={() => openWrap({ level: ch.level.id, challenge: { msg, from, thread, moves: ch.moves } })} style={{ height: '40px', fontSize: '16px' }}>Try it</button>
        )}
      </div>
    </div>
  );
}
