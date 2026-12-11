// A new message while you're elsewhere in the app (another tab, a game, another chat), or a friend just came online: a
// banner drops in at the top for a few seconds; tap it to open that chat. (The alert sound plays in cloud.ts.)
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { type Incoming, type Thread, useCloud } from '../../state/cloud';

export function ChatBanner({ onOpen }: { onOpen: (t: Thread) => void }) {
  const cloud = useCloud();
  const [shown, setShown] = useState<Incoming | null>(null);
  useEffect(() => {
    const m = cloud.incoming;
    if (!m || Date.now() - m.at > 4000) return;
    setShown(m);
    const t = setTimeout(() => setShown(null), 4500);
    return () => clearTimeout(t);
  }, [cloud.incoming]);
  if (!shown) return null;
  const who = cloud.members.find((x) => x.user_id === shown.by);
  return (
    <button type="button" class="lk-pop-in" role="status" aria-label={`New message from ${shown.from}: ${shown.text}. Open the chat`}
      onClick={() => { setShown(null); onOpen(shown.thread); }}
      style={{ position: 'absolute', left: 'calc(var(--col-x, 0px) + 12px)', top: 'calc(var(--top-shift, 0px) + 50px)', width: '366px', zIndex: 200, display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', border: 0, borderRadius: 0, background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)', fontFamily: 'inherit', color: 'var(--ink)', textAlign: 'left', cursor: 'pointer' }}>
      <span aria-hidden="true" style={{ flex: 'none', width: '36px', height: '36px', overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}>{who && <Avatar look={who.look} width={36} height={36} viewBox="6 2 22 22" />}</span>
      <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <b style={{ fontSize: '15px', lineHeight: '19px' }}>{shown.from}{shown.thread === 'group' && !shown.text.startsWith('is online') ? ' · Our circle' : ''}</b>
        <span style={{ fontSize: '14px', lineHeight: '18px', fontWeight: 500, color: 'var(--ink-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{shown.text}</span>
      </span>
    </button>
  );
}
