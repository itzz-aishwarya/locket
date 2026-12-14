import { gameName } from '../../wrap/engine';
// Wrap It Up! cards in Chat: a challenge ("Beat my 34 moves on 1-8"; Try it plays that level, and the result goes back
// to the same chat), a race invite or a play-together invite (Join opens the room; old invites say it has closed).
import { levelById, readChallenge } from '../../wrap/engine';
import { readCoop } from '../../wrap/coop';
import { readInvite } from '../../wrap/race';
import { openWrap } from '../../wrap/nav';
import { WrapPoster } from './WrapPoster';
import { miniGame , metaName } from '../../games/registry';
import { openGameRoom, readGameInvite } from '../../games/invite';

/** The poster's finished moment (with your own avatar), shrunk to a strip across the card. */
const Banner = () => (
  <div aria-hidden="true" style={{ height: '64px', overflow: 'hidden', background: 'var(--pink-light)' }}>
    <div style={{ width: '350px', height: '200px', transform: 'translateY(-58px) scale(0.6857)', transformOrigin: '0 0' }}><WrapPoster still title={false} /></div>
  </div>
);

export const isGameCard = (text: string) => !!(readChallenge(text) || readInvite(text) || readCoop(text) || readGameInvite(text));

/** Null when the message isn't a challenge or a race invite (the chat shows it as text). */
export function ChallengeCard({ text, msg, mine, from, thread }: { text: string; msg: number; mine: boolean; from: string; thread: string }) {
  // a small game's live room (Sweet Rally, Memory Locket…): Join opens the game straight into it
  const gi = readGameInvite(text), g = gi && miniGame(gi.game);
  if (gi && g) {
    const { Poster, META } = g;
    return (
      <div style={{ width: '240px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
        <div aria-hidden="true" style={{ height: '64px', overflow: 'hidden', background: 'var(--pink-light)' }}>
          <div style={{ width: '350px', height: '200px', transform: 'translateY(-58px) scale(0.6857)', transformOrigin: '0 0' }}><Poster /></div>
        </div>
        <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <b style={{ fontSize: '16px', lineHeight: '20px' }}>{mine ? 'Your' : `${from}'s`} {metaName(META)} room</b>
          <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>{text.replace(/\s*\[join:\w+:\w+\]\s*$/, '')}</span>
          <button type="button" class="px-btn pink" onClick={() => openGameRoom(gi.game, gi.room)} style={{ height: '40px', fontSize: '16px' }}>{mine ? 'Back to the room' : 'Join'}</button>
        </div>
      </div>
    );
  }
  const co = readCoop(text), clv = co && levelById(co.level);
  if (co && clv) return (
    <div style={{ width: '240px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
      <Banner />
      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <b style={{ fontSize: '16px', lineHeight: '20px' }}>Play together · {clv.name}</b>
        <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>{gameName()} · two of you on one board · {clv.id}</span>
        <button type="button" class="px-btn pink" onClick={() => openWrap({ coop: { room: co.room, level: co.level } })} style={{ height: '40px', fontSize: '16px' }}>{mine ? 'Back to the room' : 'Join'}</button>
      </div>
    </div>
  );
  const inv = readInvite(text), lv = inv && levelById(inv.level);
  if (inv && lv) return (
    <div style={{ width: '240px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
      <Banner />
      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <b style={{ fontSize: '16px', lineHeight: '20px' }}>{mine ? 'Your race' : `${from}'s race`} · {lv.name}</b>
        <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>{gameName()} live race · {lv.id}</span>
        <button type="button" class="px-btn pink" onClick={() => openWrap({ race: { room: inv.room, level: inv.level } })} style={{ height: '40px', fontSize: '16px' }}>{mine ? 'Back to the race' : 'Join race'}</button>
      </div>
    </div>
  );
  const ch = readChallenge(text);
  if (!ch) return null;
  return (
    <div style={{ width: '240px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)' }}>
      <Banner />
      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <b style={{ fontSize: '16px', lineHeight: '20px' }}>Beat {mine ? 'my' : `${from}'s`} {ch.moves} moves</b>
        <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>{gameName()} · {ch.level.id} · {ch.level.name}</span>
        {!mine && (
          <button type="button" class="px-btn pink" onClick={() => openWrap({ level: ch.level.id, challenge: { msg, from, thread, moves: ch.moves } })} style={{ height: '40px', fontSize: '16px' }}>Try it</button>
        )}
      </div>
    </div>
  );
}
