// A Wrap It Up! challenge in Chat ("Beat my 34 moves on 1-8"): a little card with the poster; friends tap Try it to
// play that level straight away, and the result goes back to the same chat.
import { readChallenge } from '../../wrap/engine';
import { openWrap } from '../../wrap/nav';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;

/** Null when the message isn't a challenge (the chat shows it as text). */
export function ChallengeCard({ text, msg, mine, from, thread }: { text: string; msg: number; mine: boolean; from: string; thread: string }) {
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
