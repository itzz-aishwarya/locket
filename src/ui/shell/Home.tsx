// The app's home (V2, decisions 61–66): a portrait hideout with a bottom bar Heartbeat · Chat · Games.
// Heartbeat: your avatar large at the top (tap = your profile), the circle, and the circle's polaroid board (V2-M4).
// Chat: the group chat (private chats arrive in V2-M3). Games: the library (Wrap It Up! and Gardenville).
import { Fragment } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { anyUnread, isOnline, refreshMembers, type Thread, unreadTotal, useCloud } from '../../state/cloud';
import { OnlineDot } from '../OnlineDot';
import { useProfile } from '../../state/profile';
import { Chat, CodeDialog, InviteDialog, JoinFailed, NeedsInvite } from '../garden/Friends';
import { ICONS, Pen, PixelIcon } from '../icons';
import { ChatList } from './ChatList';
import { GardenPoster } from './GardenPoster';
import { NewPolaroid, NewPolaroidButton, PolaroidBoard, PolaroidView, useBoard } from './Heartbeat';
import { PullToRefresh } from './PullToRefresh';
import { check as checkForUpdate } from '../../lib/update';
import { WrapPoster } from '../wrap/WrapPoster';
import { gameName } from '../../wrap/engine';
import { MINI_GAMES , metaName, metaTagline } from '../../games/registry';

export type Tab = 'heartbeat' | 'chat' | 'games';
const INK = 'var(--ink)';
const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
const R2 = 'var(--ring-2)';

type Props = { tab: Tab; onTab: (t: Tab) => void; onEditLook: () => void; onPlay: () => void; onWrap: () => void; onMini: (id: string) => void; openThread?: { thread: Thread; n: number } | null };

export function Home({ tab, onTab, onEditLook, onPlay, onWrap, onMini, openThread }: Props) {
  const cloud = useCloud(), profile = useProfile();
  const [panel, setPanel] = useState<'invite' | 'code' | null>(null);
  const [toast, setToast] = useState('');
  const [inviteNoteSeen, setInviteNoteSeen] = useState(false);
  const [joinNoteSeen, setJoinNoteSeen] = useState('');
  const [, rerender] = useState(0);
  useEffect(() => { void refreshMembers(); }, []);
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const [thread, setThread] = useState<Thread | null>(null); // the open chat, or the chat list
  useEffect(() => { if (openThread) setThread(openThread.thread); }, [openThread]); // a banner or a notification was tapped
  const [fresh, setFresh] = useState(0); // bumped by pull to refresh: the section loads again
  const unread = anyUnread(cloud), unreadCount = unreadTotal(cloud);
  const board = useBoard(tab === 'heartbeat', fresh);
  const [polaroid, setPolaroid] = useState<'new' | number | null>(null); // posting one, or one opened large
  const viewing = typeof polaroid === 'number' ? board.posts.find((p) => p.id === polaroid) : undefined;
  const overlay = polaroid === 'new' || !!viewing;

  const invite = cloud.owner && (
    <button type="button" class="px-icon-btn" aria-label="Invite a friend" onClick={() => setPanel('invite')} style={{ width: '40px', height: '40px' }}>
      <PixelIcon {...ICONS.gift} px={3} />
    </button>
  );
  const topBar = (title: string) => (
    <div style={{ position: 'absolute', left: 0, top: '48px', width: '390px', height: '48px', display: 'flex', alignItems: 'center', gap: '12px', padding: '0 16px', boxSizing: 'border-box' }}>
      <button type="button" aria-label="Your profile: edit your name, look and options" onClick={onEditLook} style={{ width: '40px', height: '40px', padding: 0, border: 0, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-4), 0 6px 0 0 var(--ink)', cursor: 'pointer' }}>
        {profile && <Avatar look={profile.look} width={40} height={40} viewBox="6 3 22 22" />}
      </button>
      <h1 style={{ margin: 0, flex: '1 1 auto', fontSize: '26px', lineHeight: '32px', fontWeight: 700 }}>{title}</h1>
      {invite}
    </div>
  );

  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <PullToRefresh enabled={!(tab === 'chat' && thread) && !overlay} onRefresh={async () => { void checkForUpdate(); await refreshMembers(); setFresh((n) => n + 1); }}>
      <Fragment key={fresh}>
      {/* everything above the tab bar follows the top bar below the phone's clock (--top-shift, main.tsx) */}
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0 }}>
      {tab === 'heartbeat' && (
        <div style={{ position: 'absolute', left: 'calc(-1 * var(--col-x, 0px))', top: 0, width: 'var(--stage-w, 390px)', bottom: '84px', overflowY: 'auto', overflowX: 'hidden', scrollbarWidth: 'none' }}>
          <div style={{ position: 'relative', left: 'var(--col-x, 0px)', width: '390px' }}>
          <div style={{ position: 'relative', height: '356px' }}>
          <div style={{ position: 'absolute', left: 'calc(-1 * var(--col-x, 0px))', top: '-120px', width: 'var(--stage-w, 390px)', height: '450px', background: 'linear-gradient(#C7E3F7 0%, #C7E3F7 30%, #E8DDF4 75%, var(--bg) 100%)' }} />
          <div style={{ position: 'absolute', left: 0, top: '48px', width: '390px', height: '48px', display: 'flex', alignItems: 'center', gap: '10px', padding: '0 16px', boxSizing: 'border-box' }}>
            <img src={asset('icon_locket.png')} alt="" style={{ width: '32px', height: '32px', imageRendering: 'pixelated' }} />
            <h1 style={{ margin: 0, flex: '1 1 auto', fontSize: '26px', lineHeight: '32px', fontWeight: 700 }}>Locket</h1>
            {invite}
          </div>
          <div aria-hidden="true" style={{ position: 'absolute', left: '30px', top: '262px', width: '112px', height: '12px', background: 'rgba(90,58,87,.18)' }} />
          <button type="button" aria-label="Your profile: edit your look" onClick={onEditLook} class="lk-in" style={{ position: 'absolute', left: '36px', top: '114px', padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}>
            {profile && <Avatar look={profile.look} width={102} height={150} alive />}
          </button>
          <div class="lk-in" style={{ position: 'absolute', left: '160px', top: '120px', width: '214px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontSize: '14px', lineHeight: '18px', fontWeight: 600, color: 'var(--ink-2)' }}>Welcome home</span>
              <span style={{ fontSize: '24px', lineHeight: '28px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Hi, {profile?.name}!</span>
            </div>
            <button type="button" onClick={onEditLook} class="px-btn" style={{ alignSelf: 'flex-start', height: '36px', padding: '0 14px', fontSize: '14px' }}><Pen /><span>Edit look</span></button>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>{cloud.circle ? `Your circle · ${cloud.members.length}` : cloud.status === 'connecting' ? 'Finding your circle…' : 'Your circle'}</span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {cloud.members.filter((m) => m.user_id !== cloud.me).map((m) => (
                  <span key={m.user_id} title={`${m.name}${isOnline(cloud, m.user_id) ? ' · online' : ''}`} style={{ position: 'relative', flex: 'none' }}>
                    <span style={{ display: 'block', width: '28px', height: '28px', overflow: 'hidden', background: '#FFF3E8', boxShadow: R2 }}><Avatar look={m.look} width={28} height={28} viewBox="6 2 22 22" /></span>
                    {isOnline(cloud, m.user_id) && <OnlineDot size={10} />}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div style={{ position: 'absolute', left: '20px', top: '312px', width: '350px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PixelIcon {...ICONS.heart} px={3} />
            <h2 style={{ margin: 0, flex: '1 1 auto', fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Heartbeat</h2>
            <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)' }}>Shared with your circle</span>
          </div>
          </div>
          {/* the board grows the section; the bottom padding keeps the last row clear of the camera button */}
          <div style={{ paddingBottom: '104px' }}><PolaroidBoard board={board} onOpen={setPolaroid} onNew={() => setPolaroid('new')} /></div>
          </div>
        </div>
      )}
      {tab === 'heartbeat' && cloud.circle && <NewPolaroidButton onClick={() => setPolaroid('new')} />}

      {tab === 'chat' && (
        <>
          {/* an open conversation gets the whole screen: no top bar, no tabs (Back returns to the list) */}
          {!thread && topBar('Chats')}
          {thread ? <Chat embedded full thread={thread} onBack={() => setThread(null)} /> : <ChatList onOpen={setThread} />}
        </>
      )}

      {tab === 'games' && (
        <>
          {topBar('Games')}
          <div style={{ position: 'absolute', left: 0, top: '104px', width: '390px', bottom: '84px', overflowY: 'auto', scrollbarWidth: 'none', padding: '8px 20px 28px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <span style={{ flex: 'none', fontSize: '14px', lineHeight: '18px', fontWeight: 600, color: 'var(--ink-2)' }}>Play together in your hideout</span>
            {MINI_GAMES.filter((g) => g.META.isNew).map(({ META, Poster }) => (
              <div key={META.id} style={{ flex: 'none', display: 'flex', flexDirection: 'column', background: 'var(--cream)', boxShadow: 'var(--ring-4), var(--block-8)' }}>
                <div style={{ position: 'relative', borderBottom: `4px solid ${INK}`, lineHeight: 0, overflow: 'hidden' }}>
                  <Poster />
                  <span class="on-scene-title" style={{ position: 'absolute', left: '14px', top: '8px', fontSize: '28px', lineHeight: '32px', fontWeight: 700 }}>{metaName(META)}</span>
                  {META.isNew && <span style={{ position: 'absolute', right: '10px', top: '10px', padding: '2px 8px', background: '#FFD86A', boxShadow: R2, fontSize: '13px', lineHeight: '18px', fontWeight: 700 }}>NEW</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px 14px' }}>
                  <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <b style={{ fontSize: '20px', lineHeight: '24px' }}>{metaName(META)}</b>
                    <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 500, color: 'var(--ink-2)' }}>{metaTagline(META)}</span>
                  </div>
                  <button type="button" class="px-btn pink" onClick={() => onMini(META.id)} style={{ height: '44px', padding: '0 20px', fontSize: '18px' }}>Play</button>
                </div>
              </div>
            ))}
            <div style={{ flex: 'none', display: 'flex', flexDirection: 'column', background: 'var(--cream)', boxShadow: 'var(--ring-4), var(--block-8)' }}>
              <div style={{ position: 'relative', borderBottom: `4px solid ${INK}`, lineHeight: 0 }}>
                <WrapPoster />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px 14px' }}>
                <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <b style={{ fontSize: '20px', lineHeight: '24px' }}>{gameName()}</b>
                  <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 500, color: 'var(--ink-2)' }}>Push gifts and crates home through ten worlds · daily puzzle with friends</span>
                </div>
                <button type="button" class="px-btn pink" onClick={onWrap} style={{ height: '44px', padding: '0 20px', fontSize: '18px' }}>Play</button>
              </div>
            </div>
            <div style={{ flex: 'none', display: 'flex', flexDirection: 'column', background: 'var(--cream)', boxShadow: 'var(--ring-4), var(--block-8)' }}>
              <div style={{ borderBottom: `4px solid ${INK}`, lineHeight: 0 }}><GardenPoster /></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px 14px' }}>
                <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <b style={{ fontSize: '20px', lineHeight: '24px' }}>Gardenville</b>
                  <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 500, color: 'var(--ink-2)' }}>Grow, sell and visit friends' gardens</span>
                </div>
                <button type="button" class="px-btn pink" onClick={onPlay} style={{ height: '44px', padding: '0 20px', fontSize: '18px' }}>Play</button>
              </div>
            </div>
            {MINI_GAMES.filter((g) => !g.META.isNew).map(({ META, Poster }) => (
              <div key={META.id} style={{ flex: 'none', display: 'flex', flexDirection: 'column', background: 'var(--cream)', boxShadow: 'var(--ring-4), var(--block-8)' }}>
                <div style={{ position: 'relative', borderBottom: `4px solid ${INK}`, lineHeight: 0, overflow: 'hidden' }}>
                  <Poster />
                  <span class="on-scene-title" style={{ position: 'absolute', left: '14px', top: '8px', fontSize: '28px', lineHeight: '32px', fontWeight: 700 }}>{metaName(META)}</span>
                  {META.isNew && <span style={{ position: 'absolute', right: '10px', top: '10px', padding: '2px 8px', background: '#FFD86A', boxShadow: R2, fontSize: '13px', lineHeight: '18px', fontWeight: 700 }}>NEW</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px 14px' }}>
                  <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <b style={{ fontSize: '20px', lineHeight: '24px' }}>{metaName(META)}</b>
                    <span style={{ fontSize: '13px', lineHeight: '17px', fontWeight: 500, color: 'var(--ink-2)' }}>{metaTagline(META)}</span>
                  </div>
                  <button type="button" class="px-btn pink" onClick={() => onMini(META.id)} style={{ height: '44px', padding: '0 20px', fontSize: '18px' }}>Play</button>
                </div>
              </div>
            ))}
            <div style={{ flex: 'none', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', background: 'var(--shade)', boxShadow: R2 }}>
              <PixelIcon {...ICONS.lock} px={3} />
              <b style={{ fontSize: '14px', lineHeight: '18px', color: 'var(--ink-2)' }}>More games coming soon</b>
            </div>
          </div>
        </>
      )}

      </div>
      </Fragment>
      </PullToRefresh>

      {!(tab === 'chat' && thread) && <nav aria-label="Sections" style={{ position: 'absolute', left: 0, bottom: 0, width: 'var(--stage-w, 390px)', height: '84px', display: 'flex', gap: '10px', padding: '10px calc(var(--col-x, 0px) + 16px) 22px', boxSizing: 'border-box', background: 'var(--cream)', boxShadow: '0 -4px 0 0 var(--ink)' }}>
        {([['heartbeat', 'Heartbeat', ICONS.heart], ['chat', 'Chat', ICONS.chat], ['games', 'Games', ICONS.games]] as const).map(([id, label, ic]) => {
          const on = tab === id;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => { onTab(id); rerender((n) => n + 1); }} style={{ position: 'relative', flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: 0, border: 0, borderRadius: 0, background: on ? 'var(--pink)' : 'transparent', boxShadow: on ? 'var(--ring-2), 0 4px 0 0 var(--ink)' : 'none', fontFamily: 'inherit', fontSize: '13px', lineHeight: '16px', fontWeight: on ? 700 : 500, color: INK, cursor: 'pointer' }}>
              <PixelIcon {...ic} px={3} />
              <span>{label}</span>
              {id === 'chat' && unread && (
                <span class="px-badge" aria-label={unreadCount ? `${unreadCount} new messages` : 'New messages'} style={{ top: '-8px', right: '14px', minWidth: '20px', height: '20px', padding: '0 5px', fontSize: '12px', fontWeight: 700 }}>
                  {unreadCount ? (unreadCount > 99 ? '99+' : unreadCount) : ''}
                </span>
              )}
            </button>
          );
        })}
      </nav>}

      {tab === 'heartbeat' && polaroid === 'new' && <NewPolaroid onClose={() => setPolaroid(null)} onPosted={() => { setPolaroid(null); board.reload(); say('Shared with your circle'); }} />}
      {tab === 'heartbeat' && viewing && <PolaroidView post={viewing} onClose={() => setPolaroid(null)} onChanged={board.reload} onReact={(k) => board.react(viewing, k)} toast={say} />}
      {panel === 'invite' && <InviteDialog onClose={() => setPanel(null)} toast={say} />}
      {panel === 'code' && <CodeDialog onClose={() => setPanel(null)} onDone={() => { setPanel(null); say(`Welcome back, ${profile?.name ?? 'friend'}!`); }} />}
      {cloud.joinError && joinNoteSeen !== cloud.joinError && !panel && <JoinFailed why={cloud.joinError} onClose={() => setJoinNoteSeen(cloud.joinError ?? '')} />}
      {cloud.status === 'needs-invite' && !inviteNoteSeen && !panel && <NeedsInvite onClose={() => setInviteNoteSeen(true)} onCode={() => { setInviteNoteSeen(true); setPanel('code'); }} />}
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </div>
  );
}
