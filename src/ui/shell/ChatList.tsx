// The Chat tab's list (V2-M3, decision 63): the group chat and a private chat with each friend, the newest
// conversation at the top, each with its newest message, its time and how many messages are new.
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { chatThreads, type Cloud, isOnline, isUnread, type Thread, useCloud, watchChat } from '../../state/cloud';
import { OnlineDot } from '../OnlineDot';
import { Loader } from '../icons';

const when = (iso: string) => {
  const d = new Date(iso), now = new Date();
  if (d.toDateString() === now.toDateString()) return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const days = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
  return days < 6 ? d.toLocaleDateString(undefined, { weekday: 'short' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};
const waiting = (c: Cloud) => (c.status === 'connecting' ? 'Connecting to your circle…' : 'Can’t reach your circle right now.');

export function ChatList({ onOpen }: { onOpen: (t: Thread) => void }) {
  const cloud = useCloud();
  const [threads, setThreads] = useState<Awaited<ReturnType<typeof chatThreads>> | null>(null); // null while loading
  useEffect(() => {
    const load = () => chatThreads().then(setThreads);
    load();
    return watchChat(load);
  }, [cloud.circle]);
  const byId = new Map(cloud.members.map((m) => [m.user_id, m]));
  const friends = cloud.members.filter((m) => m.user_id !== cloud.me);
  const lastAt = (t: Thread) => { const l = threads?.[t]?.last; return l ? Date.parse(l.created_at) : t === 'group' ? 1 : 0; };
  const preview = (t: Thread) => {
    const last = threads?.[t]?.last;
    if (!last) return t === 'group' ? 'Say hi to your circle' : 'Start a private chat';
    const who = last.user_id === cloud.me ? 'You: ' : t === 'group' ? `${byId.get(last.user_id)?.name ?? 'Friend'}: ` : '';
    return who + (last.text.replace(/\s*\[(wrap|race|coop|join):[\w-]+:[\w-]+\]\s*$/, '') || 'Sent a photo');
  };
  const row = (t: Thread, title: string, face: preact.JSX.Element, status?: string) => {
    const last = threads?.[t]?.last, unread = isUnread(cloud, t), count = cloud.unread[t] ?? 0;
    return (
      <button key={t} type="button" onClick={() => onOpen(t)} aria-label={`${title}${status ? `, ${status}` : ''}${count ? `, ${count} new message${count > 1 ? 's' : ''}` : unread ? ', new messages' : ''}`} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', border: 0, background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)', fontFamily: 'inherit', color: 'var(--ink)', textAlign: 'left', cursor: 'pointer' }}>
        {face}
        <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
            <b style={{ fontSize: '16px', lineHeight: '20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</b>
            <span style={{ flex: 'none', fontSize: '12px', lineHeight: '20px', fontWeight: 600, color: 'var(--ink-2)' }}>{last ? when(last.created_at) : ''}</span>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ flex: '1 1 auto', minWidth: 0, fontSize: '13px', lineHeight: '17px', fontWeight: unread ? 700 : 500, color: unread ? 'var(--ink)' : 'var(--ink-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{preview(t)}</span>
            {unread && (
              <span aria-hidden="true" style={{ flex: 'none', minWidth: '22px', height: '22px', padding: '0 6px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pink-dark)', boxShadow: 'var(--ring-2)', fontSize: '13px', fontWeight: 700, color: 'var(--cream)' }}>
                {count > 99 ? '99+' : count || ''}
              </span>
            )}
          </span>
        </span>
      </button>
    );
  };
  const faceOf = (look: NonNullable<ReturnType<typeof byId.get>>['look'], size: number, extra = {}) => (
    <span style={{ width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: '#FFF3E8', boxShadow: 'var(--ring-2)', flex: 'none', ...extra }}><Avatar look={look} width={size} height={size} viewBox="6 2 22 22" /></span>
  );
  const groupFace = (
    <span style={{ position: 'relative', width: '48px', height: '48px', flex: 'none' }}>
      {friends[0] && faceOf(friends[0].look, 30, { position: 'absolute', left: 0, top: 0 })}
      {byId.get(cloud.me ?? '') && faceOf(byId.get(cloud.me ?? '')!.look, 30, { position: 'absolute', right: 0, bottom: 0 })}
    </span>
  );

  return (
    <div style={{ position: 'absolute', left: 0, top: '104px', width: '390px', bottom: '84px', overflowY: 'auto', scrollbarWidth: 'none', display: 'flex', flexDirection: 'column', gap: '10px', padding: '6px 16px 20px', boxSizing: 'border-box' }}>
      {cloud.status === 'connecting' ? <Loader label="Finding your circle…" /> : !cloud.circle ? <p style={{ margin: 'auto', fontWeight: 700, color: 'var(--ink-2)' }}>{waiting(cloud)}</p> : !threads ? <Loader label="Loading chats…" /> : (
        <>
          {/* newest conversation first; chats with nothing in them yet go last (the group chat before them) */}
          {[
            { t: 'group', el: () => row('group', 'Our circle', groupFace) },
            ...(cloud.privateChats ? friends.map((m) => ({ t: m.user_id, el: () => row(m.user_id, m.name, (
              <span style={{ position: 'relative', flex: 'none' }}>{faceOf(m.look, 48)}{isOnline(cloud, m.user_id) && <OnlineDot />}</span>
            ), isOnline(cloud, m.user_id) ? 'online' : undefined) })) : []),
          ].sort((a, b) => lastAt(b.t) - lastAt(a.t)).map((r) => r.el())}
          {!cloud.privateChats && <p style={{ margin: '8px 4px', fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>Private chats with each friend arrive with the next server update.</p>}
          {cloud.privateChats && friends.length === 0 && <p style={{ margin: '8px 4px', fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' }}>When friends join with your invite link, a private chat with each of them appears here.</p>}
        </>
      )}
    </div>
  );
}
