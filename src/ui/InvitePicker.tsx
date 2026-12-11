// Who gets a game invite (decision 87): the whole circle in the group chat, or one friend in your private chat. Used by
// every game that hosts a live room, so inviting works the same way everywhere.
import { Avatar } from '../avatar/Avatar';
import { type Member, sendMessage, useCloud } from '../state/cloud';

/** Sends `text` to the chosen chat. Calls `onSent` with who it went to (or null if it couldn't be sent). */
export function InvitePicker({ title = 'Who do you invite?', text, onClose, onSent }: { title?: string; text: string; onClose: () => void; onSent: (who: string | null) => void }) {
  const cloud = useCloud();
  const friends = cloud.members.filter((m) => m.user_id !== cloud.me);
  const send = async (thread: string, who: string) => {
    onClose();
    const ok = await sendMessage(text, thread);
    onSent(ok ? who : null);
  };
  const row = (m: Member) => (
    <button key={m.user_id} type="button" class="px-btn" onClick={() => void send(m.user_id, m.name)} style={{ height: '52px', justifyContent: 'flex-start', gap: '12px', padding: '0 12px', fontSize: '17px' }}>
      <span aria-hidden="true" style={{ flex: 'none', width: '32px', height: '32px', overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}><Avatar look={m.look} width={32} height={32} viewBox="6 2 22 22" /></span>
      <span>{m.name}</span>
    </button>
  );
  return (
    <>
      <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} onClick={onClose} />
      <div class="lk-sheet lk-pop-in" role="dialog" aria-label={title}>
        <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>{title}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px', maxHeight: '380px', overflowY: 'auto', padding: '4px' }}>
          <button type="button" class="px-btn pink" onClick={() => void send('group', 'the circle')} style={{ height: '52px', justifyContent: 'flex-start', padding: '0 12px', fontSize: '17px' }}>Everyone (group chat)</button>
          {cloud.privateChats && friends.map(row)}
          {!friends.length && <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>No friends in your circle yet. Everyone can still join from the game's lobby list.</span>}
        </div>
        <button type="button" class="px-btn" onClick={onClose} style={{ width: '100%', height: '44px', fontSize: '16px', marginTop: '12px' }}>Cancel</button>
      </div>
    </>
  );
}
