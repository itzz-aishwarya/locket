// Friends (M6): the locket with your circle, visiting look-only, the weekly leaderboard, group chat and the owner's invite.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import {
  type ChatMessage, claimTransfer, isOnline, loadReads, type Reads, seenBy, setViewing, watchReads, type Cloud, inviteLink, refreshMembers, loadChat, markChatSeen, type Member, photoUrl, type Reaction, sendMessage, type Standing, standings,
  type Thread, toggleReaction, uploadPhoto, useCloud, watchChat, retryJoin } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { Coin, Digits } from '../Digits';
import { ChallengeCard, isGameCard } from '../wrap/ChallengeCard';
import { OnlineDot } from '../OnlineDot';
import { Loader } from '../icons';
import { arrowLSvg, boardSvg, chatSvg } from '../hud/svgs';

const asset = (n: string) => `${import.meta.env.BASE_URL}assets/${n}`;
const INK = 'var(--ink)';
const Svg = ({ html }: { html: string }) => <span aria-hidden="true" style={{ display: 'flex', lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: html }} />;
/** What to say while there's no circle yet: still connecting, or the server can't be reached. */
const waiting = (c: Cloud) => (c.status === 'connecting' ? 'Connecting to your circle…' : 'Can’t reach your circle right now. Your garden still saves on this phone.');

const Close = ({ onClick, label }: { onClick: () => void; label: string }) => (
  <button type="button" aria-label={label} class="px-icon-btn" onClick={onClick}>
    <svg width="16" height="16" viewBox="0 0 4 4" aria-hidden="true" shape-rendering="crispEdges"><path fill={INK} d="M0 0h1v1H0zM3 0h1v1H3zM1 1h2v2H1zM0 3h1v1H0zM3 3h1v1H3z" /></svg>
  </button>
);

// ---------- the locket (decisions 7, 37, 51) ----------
export function LocketOverlay({ here, onClose, onPick }: { here: string | null; onClose: () => void; onPick: (m: Member | null) => void }) {
  useEffect(() => { void refreshMembers(); }, []); // pick up friends' latest looks
  const cloud = useCloud(), profile = useProfile();
  const [open, setOpen] = useState(false);
  const [shake, setShake] = useState(false);
  const crack = () => { setShake(true); setTimeout(() => { setShake(false); setOpen(true); }, 420); };
  const people = useMemo(() => {
    const others = cloud.members.filter((m) => m.user_id !== cloud.me);
    return [{ user_id: cloud.me ?? 'me', name: profile?.name ?? 'You', look: profile!.look, joined_at: '', you: true }, ...others.map((m) => ({ ...m, you: false }))].slice(0, 6);
  }, [cloud.members, profile]);
  // Two per row in the middle of the open locket; an odd one out sits centred.
  const spot = (i: number) => {
    const lone = i === people.length - 1 && people.length % 2 === 1;
    return { left: lone ? 145 : 75 + (i % 2) * 140, top: 196 + Math.floor(i / 2) * 156 };
  };
  const label = { padding: '4px 12px', background: 'var(--cream)', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)', color: 'var(--ink)' };

  return (
    <>
      <div class="lk-dim" onClick={onClose} style={{ background: 'rgba(40, 20, 36, 0.72)' }} />
      <button type="button" class="lk-in px-btn" aria-label="Close the locket" onClick={onClose} style={{ position: 'absolute', left: '12px', top: 'calc(var(--top-shift, 0px) + 50px)', height: '44px', padding: '0 14px 0 10px', fontSize: '16px' }}>
        <Svg html={arrowLSvg} /><span>Back</span>
      </button>
      {!open && (
        <>
          <div aria-hidden="true" style={{ position: 'absolute', left: '189px', top: 'calc(var(--top-shift, 0px) + 104px)', width: '12px', height: 'calc(196px - var(--top-shift, 0px))', background: `url(${asset('chain.png')}) 0 0 / 12px 16px repeat-y`, imageRendering: 'pixelated' }} />
          <button type="button" aria-label="Open your locket" onClick={crack} class={shake ? 'lk-shake' : ''} style={{ position: 'absolute', left: '85px', top: '290px', width: '220px', height: '242px', padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}>
            <img src={asset('locket_closed.png')} alt="" style={{ width: '220px', height: '242px', imageRendering: 'pixelated', display: 'block' }} />
          </button>
          <p class="lk-tap" style={{ position: 'absolute', left: '40px', top: '566px', width: '310px', boxSizing: 'border-box', margin: 0, ...label, textAlign: 'center', fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Tap to open your locket</p>
        </>
      )}
      {open && (
        <>
          <img class="lk-hl" src={asset('locket_half_l.png')} alt="" aria-hidden="true" style={{ position: 'absolute', left: '-6px', top: '250px', width: '84px', height: '152px', imageRendering: 'pixelated' }} />
          <img class="lk-hr" src={asset('locket_half_r.png')} alt="" aria-hidden="true" style={{ position: 'absolute', left: '310px', top: '250px', width: '88px', height: '152px', imageRendering: 'pixelated' }} />
          {people.map((m, i) => {
            const isHere = m.you ? here === null : here === m.user_id;
            const frame = isHere ? 'var(--pink-dark)' : '#C4873E';
            return (
              <button key={m.user_id} type="button" class="lk-port" aria-label={`${m.you ? 'You. Go home to your garden' : `Visit ${m.name}'s garden`}${isHere ? ', you are here' : ''}`} onClick={() => onPick(m.you ? null : m)}
                style={{ position: 'absolute', left: `${spot(i).left}px`, top: `${spot(i).top}px`, width: '100px', padding: 0, border: 0, background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer', animationDelay: `${0.5 + i * 0.1}s` }}>
                <span style={{ position: 'relative', width: '100px', height: '100px', boxSizing: 'border-box', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', background: m.you ? 'var(--pink-light)' : '#FFF3E8', boxShadow: `0 -4px 0 0 ${frame}, 0 4px 0 0 ${frame}, -4px 0 0 0 ${frame}, 4px 0 0 0 ${frame}, 0 8px 0 0 ${INK}, inset 0 0 0 4px #FFDA87`, overflow: 'visible' }}>
                  <span style={{ width: '92px', height: '92px', overflow: 'hidden', display: 'flex' }}><Avatar look={m.look} width={92} height={92} viewBox="6 1 23 23" /></span>
                  {isHere && (
                    <span class="lk-bump" style={{ position: 'absolute', left: '50%', top: '-30px', marginLeft: '-46px', width: '92px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', background: 'var(--pink)', boxShadow: 'var(--ring-2)', fontSize: '12px', lineHeight: '16px', fontWeight: 700, whiteSpace: 'nowrap', animationIterationCount: 'infinite', animationDuration: '1.6s' }}>You’re here</span>
                  )}
                  {m.you && <span style={{ position: 'absolute', left: '4px', top: '4px', padding: '2px 6px', background: 'var(--pink)', fontSize: '12px', lineHeight: '16px', fontWeight: 700 }}>Home</span>}
                </span>
                <span style={{ ...label, padding: '1px 10px', fontSize: '15px', lineHeight: '20px', fontWeight: 700, maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</span>
              </button>
            );
          })}
          {people.length === 1 && (
            <p style={{ position: 'absolute', left: '40px', top: '372px', width: '310px', boxSizing: 'border-box', margin: 0, textAlign: 'center', ...label, fontSize: '16px', lineHeight: '20px', fontWeight: 700 }}>
              {cloud.owner ? 'Your circle is empty for now · send your invite link to friends' : 'Your friends will appear here'}
            </p>
          )}
          <p class="lk-tap" style={{ position: 'absolute', left: '40px', top: '680px', width: '310px', boxSizing: 'border-box', margin: 0, textAlign: 'center', ...label, fontSize: '16px', lineHeight: '20px', fontWeight: 700 }}>Tap a friend to visit their garden. Tap yourself to go home.</p>
        </>
      )}
    </>
  );
}

// ---------- visiting: look only (decision 16) ----------
export function VisitHud({ name, onHome, onLocket }: { name: string; onHome: () => void; onLocket: () => void }) {
  return (
    <>
      <button type="button" class="lk-in px-btn" onClick={onHome} style={{ position: 'absolute', left: '12px', top: '52px', height: '40px', padding: '0 14px 0 10px', fontSize: '16px' }}>
        <Svg html={arrowLSvg} /><span>Home</span>
      </button>
      <div class="lk-in" style={{ position: 'absolute', left: 0, top: '108px', width: '390px', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
        <div class="px-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 20px 10px' }}>
          <span style={{ fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>{name}’s garden</span>
          <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)' }}>Look only · walk around and see what’s growing</span>
        </div>
      </div>
      <div class="lk-in" style={{ position: 'absolute', right: '12px', top: '50px' }}>
        <button type="button" class="px-icon-btn" aria-label="Open your locket" onClick={onLocket} style={{ background: 'var(--pink)', boxShadow: 'var(--ring-4), var(--block-8), inset 0 4px 0 0 var(--pink-light), inset 0 -4px 0 0 var(--pink-dark)' }}>
          <img src={asset('icon_locket.png')} alt="" style={{ width: '40px', height: '40px', imageRendering: 'pixelated' }} />
        </button>
      </div>
    </>
  );
}

// ---------- weekly leaderboard (decisions 20, 50) ----------
export function Leaderboard({ onClose }: { onClose: () => void }) {
  useEffect(() => { void refreshMembers(); }, []); // pick up friends' latest looks
  const cloud = useCloud();
  const [tab, setTab] = useState<'coins' | 'harvests'>('coins');
  const [rows, setRows] = useState<Standing[] | null>(null);
  useEffect(() => { standings().then(setRows); }, [cloud.circle]);
  const ranked = (rows ?? []).slice().sort((a, b) => (tab === 'coins' ? b.earned - a.earned : b.harvests - a.harvests) || a.member.name.localeCompare(b.member.name));
  const val = (s: Standing) => (tab === 'coins' ? s.earned : s.harvests);
  const top = Math.max(1, ...ranked.map(val));
  const medal = ['#C4873E', '#8E8AA6', '#B9785A'];
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  const podium = [1, 0, 2].map((r, i) => ({ s: ranked[r], r, x: [8, 96, 184][i], h: [54, 78, 38][i], bg: ['#E4E0F0', '#FFE7A8', '#F4D2BF'][i] })).filter((p) => p.s);

  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-sheet" role="dialog" aria-label="Weekly leaderboard" style={{ height: '620px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Svg html={boardSvg} />
          <h2 style={{ margin: 0, flex: '1 1 auto', fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>This week</h2>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '28px', padding: '0 8px', background: '#EDE2F7', boxShadow: 'var(--ring-2)', fontSize: '12px', fontWeight: 700 }}>Resets in <Digits value={`${daysLeft}`} z={2} />d</span>
          <Close onClick={onClose} label="Close leaderboard" />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div role="tablist" style={{ display: 'flex', gap: '12px' }}>
            {(['coins', 'harvests'] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} style={{ height: '36px', padding: '0 14px', border: 0, borderRadius: 0, background: tab === t ? 'var(--pink)' : 'var(--cream)', boxShadow: `var(--ring-4), 0 ${tab === t ? 4 : 8}px 0 0 ${INK}`, fontSize: '16px', fontWeight: tab === t ? 700 : 500, color: INK, cursor: 'pointer' }}>{t === 'coins' ? 'Coins' : 'Harvests'}</button>
            ))}
          </div>
        </div>
        {!cloud.circle && cloud.status !== 'connecting' ? (
          <p style={{ margin: 'auto', fontSize: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>{waiting(cloud)}</p>
        ) : !cloud.circle || rows === null ? (
          <Loader label="Loading this week…" />
        ) : (
          <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div aria-hidden="true" style={{ position: 'relative', flex: 'none', alignSelf: 'center', width: '272px', height: '200px', overflow: 'hidden', background: '#DDF1CF', boxShadow: 'var(--ring-2)' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18px', background: '#B9E0A0' }} />
              {podium.map((p) => (
                <div key={p.r}>
                  <div style={{ position: 'absolute', left: `${p.x}px`, bottom: '10px', width: '80px', height: `${p.h}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '6px', boxSizing: 'border-box', background: p.bg, boxShadow: 'var(--ring-2)' }}>
                    <Digits value={p.r + 1} z={4} />
                    <span style={{ marginTop: '4px', fontSize: '12px', fontWeight: 700 }}>{p.s.member.user_id === cloud.me ? 'You' : p.s.member.name}</span>
                  </div>
                  <div style={{ position: 'absolute', left: `${p.x + 6}px`, bottom: `${10 + p.h - 6}px` }}><Avatar look={p.s.member.look} width={68} height={100} /></div>
                </div>
              ))}
            </div>
            <div role="list" style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', padding: '2px' }}>
              {ranked.map((s, i) => {
                const you = s.member.user_id === cloud.me;
                return (
                  <div key={s.member.user_id} role="listitem" style={{ flex: 'none', height: '34px', display: 'flex', alignItems: 'center', gap: '10px', padding: '0 10px 0 6px', background: you ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-2)' }}>
                    <span style={{ width: '20px', display: 'flex', justifyContent: 'center', color: i < 3 ? medal[i] : 'var(--ink-2)' }}><Digits value={i + 1} z={3} /></span>
                    <span style={{ width: '28px', height: '28px', overflow: 'hidden', background: 'var(--bg)', boxShadow: 'var(--ring-2)' }}><Avatar look={s.member.look} width={28} height={28} viewBox="6 2 22 22" /></span>
                    <span style={{ width: '64px', fontSize: '15px', fontWeight: you ? 700 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{you ? 'You' : s.member.name}</span>
                    <span style={{ flex: '1 1 auto', height: '8px', background: 'var(--shade)', boxShadow: 'var(--ring-2)' }}><span style={{ display: 'block', width: `${Math.max(4, Math.round((val(s) / top) * 100))}%`, height: '8px', background: you ? 'var(--pink-dark)' : i === 0 ? '#F2C46B' : 'var(--lilac-dark)' }} /></span>
                    <span style={{ width: '70px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>{tab === 'coins' ? <Coin size={16} /> : <img src={asset('tool_basket.png')} alt="" style={{ width: '18px', height: '18px', imageRendering: 'pixelated' }} />}<Digits value={val(s)} z={3} /></span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--ink-2)', textAlign: 'center' }}>{tab === 'coins' ? 'Coins earned from selling this week · gift coins don’t count · resets every Monday' : 'Plots harvested this week · resets every Monday'}</span>
      </div>
    </>
  );
}

// ---------- group chat (decisions 19, 53) ----------
const REACT: Record<Reaction, { name: string; g: string[]; c: string[] }> = {
  heart: { name: 'heart', g: ['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...', '.......'], c: ['var(--pink-dark)', '#FFFFFF', 'var(--pink-dark)'] },
  star: { name: 'star', g: ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], c: ['#F2C46B', '#FFFFFF', '#F2C46B'] },
  laugh: { name: 'laughing face', g: ['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], c: ['#FFD86A', INK, 'var(--pink-dark)'] },
  flower: { name: 'flower', g: ['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], c: ['var(--pink-mid)', '#FFD86A', '#8ED07A'] },
};
const ReactIcon = ({ k, size }: { k: Reaction; size: number }) => {
  const r = REACT[k], d = ['', '', ''];
  r.g.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '.') d[+v - 1] += `M${x} ${y}h1v1h-1z`; }));
  return <svg width={size} height={size} viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true" style={{ flex: 'none' }}>{d.map((p, i) => <path key={i} fill={r.c[i]} d={p} />)}</svg>;
};
/** WhatsApp-style status on your own messages: a clock while sending, one tick when sent, two pink ticks when seen. */
function Ticks({ state }: { state: 'sending' | 'sent' | 'seen' }) {
  const label = state === 'sending' ? 'Sending' : state === 'sent' ? 'Sent' : 'Seen';
  const c = state === 'seen' ? '#E05A8A' : '#9B8398';
  const d = state === 'sending'
    ? 'M2 0h3v1H2zM1 1h1v1H1zM5 1h1v1H5zM0 2h1v3H0zM6 2h1v3H6zM1 5h1v1H1zM5 5h1v1H5zM2 6h3v1H2zM3 2h1v2H3zM4 3h1v1H4z'
    : state === 'sent'
      ? 'M0 3h1v1H0zM1 4h1v1H1zM2 5h1v1H2zM3 4h1v1H3zM4 3h1v1H4zM5 2h1v1H5zM6 1h1v1H6z'
      : 'M0 3h1v1H0zM1 4h1v1H1zM2 5h1v1H2zM3 4h1v1H3zM4 3h1v1H4zM5 2h1v1H5zM6 1h1v1H6zM4 5h1v1H4zM5 4h1v1H5zM6 3h1v1H6zM7 2h1v1H7zM8 1h1v1H8zM9 0h1v1H9z';
  const w = state === 'seen' ? 10 : 7;
  return (
    <svg role="img" aria-label={label} width={w * 2} height={14} viewBox={`0 0 ${w} 7`} shape-rendering="crispEdges" style={{ display: 'block', flex: 'none' }}>
      <path fill={c} d={d} />
    </svg>
  );
}

const hhmm = (iso: string) => { const d = new Date(iso); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

/** A photo in a chat bubble, fetched with a short-lived private link. */
function ChatPhoto({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let on = true; void photoUrl(path).then((u) => on && setUrl(u)); return () => { on = false; }; }, [path]);
  return (
    <span style={{ display: 'block', width: '180px', height: '180px', padding: '5px', boxSizing: 'content-box', background: '#FFFFFF', boxShadow: 'var(--ring-2)' }}>
      {url ? <img src={url} alt="Photo" style={{ width: '180px', height: '180px', objectFit: 'cover', display: 'block' }} /> : <span style={{ display: 'block', width: '180px', height: '180px', background: 'var(--shade)' }} />}
    </span>
  );
}

/** A chat: the group chat ('group') or a private chat with one friend. In the app it fills the Chat tab (embedded;
 *  `full` = the whole screen, the app's bars hidden), with Back to the chat list; elsewhere it opens as a sheet. */
export function Chat({ onClose, embedded = false, full = false, thread = 'group', onBack }: { onClose?: () => void; embedded?: boolean; full?: boolean; thread?: Thread; onBack?: () => void }) {
  useEffect(() => { void refreshMembers(); }, []); // pick up friends' latest looks
  const cloud = useCloud(), profile = useProfile();
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [picking, setPicking] = useState<number | null>(null);
  // messages you've sent that the server hasn't confirmed yet (a clock), or that failed (tap to try again)
  const [pending, setPending] = useState<{ key: string; text: string; at: string; failed?: boolean }[]>([]);
  const [reads, setReads] = useState<Reads>({});
  const reload = useRef(async () => {});
  useEffect(() => {
    setLoaded(false); setMsgs([]); setPending([]);
    let on = true;
    const load = reload.current = () => loadChat(thread).then((m) => { if (!on) return; setMsgs(m); setLoaded(true); markChatSeen(thread); });
    void load();
    const stop = watchChat(() => void load());
    const getReads = () => loadReads().then((r) => on && setReads(r));
    void getReads();
    const stopReads = watchReads(() => void getReads());
    setViewing(thread); // its new messages are read as they arrive (no badge, no banner)
    return () => { on = false; stop(); stopReads(); setViewing(null); };
  }, [cloud.circle, thread]);
  const friend = thread === 'group' ? null : cloud.members.find((m) => m.user_id === thread) ?? null;
  const file = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState('');
  const sendPhoto = async (f: File | undefined) => {
    if (!f) return;
    setSending('Sending your photo…');
    const up = await uploadPhoto(f, thread);
    if (up.path) await sendMessage('', thread, up.path);
    setSending(up.error ?? '');
    if (up.error) setTimeout(() => setSending(''), 3000);
  };
  const byId = new Map(cloud.members.map((m) => [m.user_id, m]));
  // it shows straight away with a clock; once saved it becomes a real message (one tick), or turns red to try again
  const deliver = async (key: string, t: string) => {
    setPending((p) => p.map((x) => (x.key === key ? { ...x, failed: false } : x)));
    const ok = await sendMessage(t, thread);
    if (ok) { await reload.current(); setPending((p) => p.filter((x) => x.key !== key)); }
    else setPending((p) => p.map((x) => (x.key === key ? { ...x, failed: true } : x)));
  };
  const send = () => {
    const t = draft.trim();
    if (!t) return;
    setDraft('');
    const key = `${Date.now()}-${Math.random()}`;
    setPending((p) => [...p, { key, text: t, at: new Date().toISOString() }]);
    void deliver(key, t);
  };

  return (
    <>
      {!embedded && <div class="lk-dim" onClick={onClose} />}
      <div class={embedded ? '' : 'lk-sheet'} role={embedded ? undefined : 'dialog'} aria-label="Group chat" style={embedded
        ? { position: 'absolute', left: 0, top: full ? '48px' : '104px', width: '390px', bottom: full ? 0 : '84px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '10px', padding: full ? '4px 16px 28px' : '4px 16px 12px' }
        : { height: '700px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {onBack ? <button type="button" class="px-icon-btn" aria-label="Back to chats" onClick={onBack} style={{ width: '40px', height: '40px' }}><Svg html={arrowLSvg} /></button> : <Svg html={chatSvg} />}
          {friend && (
            <span style={{ position: 'relative', flex: 'none' }}>
              <span style={{ display: 'block', width: '32px', height: '32px', overflow: 'hidden', background: '#FFF3E8', boxShadow: 'var(--ring-2)' }}><Avatar look={friend.look} width={32} height={32} viewBox="6 2 22 22" /></span>
              {isOnline(cloud, friend.user_id) && <OnlineDot size={10} />}
            </span>
          )}
          <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{friend ? friend.name : 'Our circle'}</h2>
            {friend && isOnline(cloud, friend.user_id) && <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: '#3F9A52' }}>Online</span>}
            {!friend && cloud.online.length > 0 && <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: '#3F9A52' }}>{cloud.online.length} online</span>}
          </span>
          {!friend && (
            <div role="img" aria-label={cloud.members.map((m) => m.name).join(', ')} style={{ display: 'flex', gap: '4px', marginLeft: '2px', overflow: 'hidden' }}>
              {cloud.members.slice(0, 6).map((m) => <span key={m.user_id} style={{ flex: 'none', width: '22px', height: '22px', overflow: 'hidden', background: m.user_id === cloud.me ? 'var(--pink-light)' : '#FFF3E8', boxShadow: 'var(--ring-2)' }}><Avatar look={m.look} width={22} height={22} viewBox="6 2 22 22" /></span>)}
            </div>
          )}
          <span style={{ flex: '1 1 auto' }} />
          {onClose && <Close onClick={onClose} label="Close chat" />}
        </div>
        <div role="log" aria-label="Messages" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column-reverse', gap: '10px', padding: '10px 12px', background: 'var(--bg)', boxShadow: 'var(--ring-2)' }}>
          {!cloud.circle && (cloud.status === 'connecting' ? <Loader label="Finding your circle…" /> : <p style={{ margin: 'auto', fontWeight: 700, color: 'var(--ink-2)' }}>{waiting(cloud)}</p>)}
          {cloud.circle && !loaded && <Loader label="Loading messages…" />}
          {cloud.circle && loaded && msgs.length === 0 && <p style={{ margin: 'auto', fontWeight: 700, color: 'var(--ink-2)', textAlign: 'center' }}>{friend ? `Say hi to ${friend.name}! Only the two of you can see this chat.` : 'Say hi to your circle!'}</p>}
          {pending.slice().reverse().map((p) => (
            <div key={p.key} style={{ flex: 'none', display: 'flex', flexDirection: 'row-reverse', alignItems: 'flex-start', gap: '8px' }}>
              <span aria-hidden="true" style={{ flex: 'none', width: '32px', height: '32px', overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}>{profile && <Avatar look={profile.look} width={32} height={32} viewBox="6 2 22 22" />}</span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', maxWidth: '260px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--ink-2)' }}>You<Digits value={hhmm(p.at)} z={2} />{p.failed ? null : <Ticks state="sending" />}</span>
                <span style={{ padding: '6px 10px', background: 'var(--pink)', boxShadow: `var(--ring-2), 0 4px 0 0 ${INK}`, fontSize: '16px', lineHeight: '20px', fontWeight: 500, wordBreak: 'break-word', opacity: p.failed ? 0.6 : 0.85 }}>{p.text}</span>
                {p.failed && <button type="button" onClick={() => void deliver(p.key, p.text)} style={{ padding: '2px 8px', border: 0, borderRadius: 0, background: 'transparent', fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, color: '#C93D55', cursor: 'pointer' }}>Not sent · tap to try again</button>}
              </div>
            </div>
          ))}
          {msgs.slice().reverse().map((m) => {
            const mine = m.user_id === cloud.me, who = byId.get(m.user_id);
            const look = mine ? profile?.look : who?.look;
            const counts = (Object.keys(REACT) as Reaction[]).map((k) => ({ k, n: m.reactions.filter((r) => r.kind === k).length, me: m.reactions.some((r) => r.kind === k && r.user_id === cloud.me) })).filter((r) => r.n);
            return (
              <div key={m.id} style={{ flex: 'none', display: 'flex', flexDirection: mine ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: '8px' }}>
                <span aria-hidden="true" style={{ flex: 'none', width: '32px', height: '32px', overflow: 'hidden', background: mine ? 'var(--pink-light)' : '#FFF3E8', boxShadow: 'var(--ring-2)' }}>{look && <Avatar look={look} width={32} height={32} viewBox="6 2 22 22" />}</span>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', gap: '4px', maxWidth: '260px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: 'var(--ink-2)' }}>{mine ? 'You' : who?.name ?? 'Friend'}<Digits value={hhmm(m.created_at)} z={2} />{mine && <Ticks state={seenBy(reads, thread, m.created_at) ? 'seen' : 'sent'} />}</span>
                  {m.photo && <button type="button" onClick={() => setPicking(picking === m.id ? null : m.id)} aria-label={`${mine ? 'You' : who?.name} sent a photo. Tap to react`} style={{ padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}><ChatPhoto path={m.photo} /></button>}
                  {m.text && isGameCard(m.text) && <ChallengeCard text={m.text} msg={m.id} mine={mine} from={who?.name ?? 'Friend'} thread={thread} />}
                  {m.text && !isGameCard(m.text) && <button type="button" onClick={() => setPicking(picking === m.id ? null : m.id)} aria-label={`${mine ? 'You' : who?.name}: ${m.text}. Tap to react`} style={{ textAlign: 'left', padding: '6px 10px', border: 0, borderRadius: 0, background: mine ? 'var(--pink)' : 'var(--cream)', boxShadow: `var(--ring-2), 0 4px 0 0 ${INK}`, fontSize: '16px', lineHeight: '20px', fontWeight: 500, color: INK, cursor: 'pointer', wordBreak: 'break-word' }}>{m.text}</button>}
                  {counts.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px', paddingTop: '2px' }}>
                      {counts.map((r) => <button key={r.k} type="button" aria-pressed={r.me} onClick={() => toggleReaction(m, r.k)} style={{ height: '22px', display: 'flex', alignItems: 'center', gap: '4px', padding: '0 6px', border: 0, borderRadius: 0, background: r.me ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-2)', color: INK, cursor: 'pointer' }}><ReactIcon k={r.k} size={14} /><Digits value={r.n} z={2} /></button>)}
                    </div>
                  )}
                  {picking === m.id && (
                    <div class="lk-pop-in" role="group" aria-label="React" style={{ display: 'flex', gap: '8px', padding: '6px 8px', background: 'var(--cream)', boxShadow: `var(--ring-2), 0 4px 0 0 ${INK}` }}>
                      {(Object.keys(REACT) as Reaction[]).map((k) => <button key={k} type="button" aria-label={`React with a ${REACT[k].name}`} onClick={() => { setPicking(null); toggleReaction(m, k); }} style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}><ReactIcon k={k} size={21} /></button>)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {sending && <p role="status" style={{ margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>{sending}</p>}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {cloud.privateChats && (
            <>
              <button type="button" class="px-icon-btn" aria-label="Send a photo" disabled={!cloud.circle || !!sending} onClick={() => file.current?.click()} style={{ flex: 'none', width: '44px', height: '44px' }}>
                <svg width="27" height="21" viewBox="0 0 9 7" shape-rendering="crispEdges" aria-hidden="true"><path fill={INK} d="M0 0h9v1H0zM0 6h9v1H0zM0 1h1v5H0zM8 1h1v5H8zM1 4h1v1H1zM1 5h3v1H1zM2 3h1v1H2zM3 4h1v1H3zM4 3h2v1H4zM3 2h1v1H3z" /><path fill="var(--pink-dark)" d="M5 1h2v2H5z" /></svg>
              </button>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ''; void sendPhoto(f); }} />
            </>
          )}
          <label class="px-field" style={{ flex: '1 1 auto', minWidth: 0, height: '44px' }}>
            <input type="text" maxLength={300} placeholder={friend ? `Message ${friend.name}…` : 'Say something to your circle…'} value={draft} enterKeyHint="send" onInput={(e) => setDraft((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') void send(); }} />
          </label>
          <button type="button" class="px-btn pink" disabled={!draft.trim() || !cloud.circle} onPointerDown={(e) => e.preventDefault()} onClick={send} style={{ height: '44px', padding: '0 16px', fontSize: '16px' }}>Send</button>
        </div>
      </div>
    </>
  );
}

// ---------- invite (owner only, decisions 2 and 21) ----------
export function InviteDialog({ onClose, toast }: { onClose: () => void; toast: (m: string) => void }) {
  const cloud = useCloud();
  const link = cloud.invite ? inviteLink(cloud.invite) : '';
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Join my Locket', text: 'Come grow a garden with me 🌸', url: link });
      else { await navigator.clipboard.writeText(link); toast('Invite link copied'); }
    } catch { /* cancelled */ }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast('Invite link copied'); } catch { toast('Couldn’t copy · hold the link to copy it'); } };
  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-pop-in px-panel" role="dialog" aria-modal="true" aria-labelledby="invite-title" style={{ position: 'absolute', left: '20px', top: '240px', width: '350px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '16px 20px 20px' }}>
        <img src={asset('icon_locket.png')} alt="" style={{ width: '40px', height: '40px', imageRendering: 'pixelated' }} />
        <h2 id="invite-title" style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Invite a friend</h2>
        <p style={{ margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center' }}>Send this link to a friend. Opening it lets them make an avatar and join your circle ({cloud.members.length}/6).</p>
        <input readOnly value={link || 'Connecting…'} onFocus={(e) => (e.target as HTMLInputElement).select()} style={{ width: '100%', height: '36px', boxSizing: 'border-box', padding: '0 10px', border: 0, background: 'var(--cream-2)', boxShadow: 'var(--ring-2)', fontSize: '12px', fontWeight: 600, color: INK }} />
        <div style={{ display: 'flex', gap: '12px', marginTop: '8px', paddingBottom: '8px' }}>
          <button type="button" class="px-btn" style={{ width: '120px', height: '44px', fontSize: '16px' }} onClick={copy} disabled={!link}>Copy</button>
          <button type="button" class="px-btn pink" style={{ width: '160px', height: '44px', fontSize: '16px' }} onClick={share} disabled={!link}>Share link</button>
        </div>
      </div>
    </>
  );
}

/** Shown when this phone has no invite link and the circle already exists (one circle only, decision 1). */
export function NeedsInvite({ onClose, onCode }: { onClose: () => void; onCode: () => void }) {
  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-pop-in px-panel" role="dialog" aria-modal="true" aria-labelledby="needs-title" style={{ position: 'absolute', left: '20px', top: '220px', width: '350px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '16px 20px 20px' }}>
        <img src={asset('icon_locket.png')} alt="" style={{ width: '40px', height: '40px', imageRendering: 'pixelated' }} />
        <h2 id="needs-title" style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Locket is a private circle</h2>
        <p style={{ margin: 0, fontSize: '16px', lineHeight: '20px', fontWeight: 500, color: 'var(--ink-2)', textAlign: 'center' }}>Ask a friend in the circle for their invite link and open it on this phone. Your garden keeps growing here meanwhile.</p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '8px', paddingBottom: '8px' }}>
          <button type="button" class="px-btn" style={{ width: '170px', height: '44px', fontSize: '16px' }} onClick={onCode}>I have a code</button>
          <button type="button" class="px-btn pink" style={{ width: '120px', height: '44px', fontSize: '16px' }} onClick={onClose}>OK</button>
        </div>
      </div>
    </>
  );
}

/** Opening an invite link didn't work (the circle is full, the link is old…): say why, and let them try again. */
export function JoinFailed({ why, onClose }: { why: string; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => { setBusy(true); await retryJoin(); setBusy(false); };
  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      <div class="lk-pop-in px-panel" role="alertdialog" aria-modal="true" aria-labelledby="joinfail-title" style={{ position: 'absolute', left: '20px', top: '220px', width: '350px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '16px 20px 20px' }}>
        <img src={asset('icon_locket.png')} alt="" style={{ width: '40px', height: '40px', imageRendering: 'pixelated' }} />
        <h2 id="joinfail-title" style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Couldn’t join the circle</h2>
        <p style={{ margin: 0, fontSize: '16px', lineHeight: '20px', fontWeight: 500, color: 'var(--ink-2)', textAlign: 'center' }}>{why}</p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '8px', paddingBottom: '8px' }}>
          <button type="button" class="px-btn pink" disabled={busy} style={{ width: '150px', height: '44px', fontSize: '16px' }} onClick={retry}>{busy ? 'Trying…' : 'Try again'}</button>
          <button type="button" class="px-btn" style={{ width: '120px', height: '44px', fontSize: '16px' }} onClick={onClose}>Later</button>
        </div>
      </div>
    </>
  );
}

/** Moving from another phone: enter the code your old phone made (Me tab → New phone). */
export function CodeDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const cloud = useCloud();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => {
    if (code.length < 8 || busy) return;
    setBusy(true); setErr('');
    const e = await claimTransfer(code);
    setBusy(false);
    if (e) setErr(e); else onDone();
  };
  return (
    <>
      <div class="lk-dim" onClick={onClose} />
      {/* Sits high so the phone keyboard doesn't cover it. */}
      <div class="lk-pop-in px-panel" role="dialog" aria-modal="true" aria-labelledby="code-title" style={{ position: 'absolute', left: '20px', top: '120px', width: '350px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '14px 20px 18px' }}>
        <h2 id="code-title" style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Moving from another phone?</h2>
        <p style={{ margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)', textAlign: 'center' }}>On your old phone open your profile → Me → New phone, then type the code here. Your look, garden and place in the circle move over.</p>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <input
            type="text"
            aria-label="Code from your old phone"
            value={code}
            maxLength={8}
            autoComplete="off"
            autoCapitalize="characters"
            spellcheck={false}
            enterKeyHint="go"
            placeholder="ABCD2345"
            onInput={(e) => setCode((e.target as HTMLInputElement).value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
            onKeyDown={(e) => { if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); void go(); } }}
            style={{ width: '200px', height: '44px', boxSizing: 'border-box', padding: '0 12px', border: 0, background: 'var(--cream-2)', boxShadow: 'var(--ring-2)', fontFamily: 'inherit', fontSize: '20px', letterSpacing: '2px', fontWeight: 700, color: INK }}
          />
          <button type="button" class="px-btn pink" disabled={code.length < 8 || busy || cloud.status === 'connecting'} onPointerDown={(e) => e.preventDefault()} onClick={go} style={{ width: '110px', height: '44px', fontSize: '16px' }}>{busy ? '…' : 'Move'}</button>
        </div>
        {err && <p role="alert" style={{ margin: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: INK, textAlign: 'center' }}>{err}</p>}
        <button type="button" class="px-btn" onClick={onClose} style={{ height: '36px', padding: '0 16px', fontSize: '12px' }}>Cancel</button>
      </div>
    </>
  );
}
