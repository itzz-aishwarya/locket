import { metaName } from '../registry';
// Dress-Up Day: a daily styling contest. Everyone in the circle gets the same theme; you style a copy of your look
// (hair, eyes, outfit; skin stays yours) and enter it, then vote for a favourite among the circle's entries, names hidden
// until you've voted. Yesterday's most-voted look wins the crown; the Hall of crowns counts each friend's wins.
// Your entry can be replaced until you vote. Offline (or without a circle) you can still style and preview.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { Loader } from '../../ui/icons';
import { Header } from '../../ui/wrap/Wrap';
import { Crown, Face, Heart, INK, Stage } from './art';
import { castVote, crowns, type DressData, type Entry, readLocal, shuffled, submitEntry, tally, useDress, winners, writeLocal } from './data';
import { Styler } from './Styler';
import { dayKey, hintHex, type Theme, themeFor, yesterdayKey } from './themes';

export const META = { id: 'dressup', name: 'Dress-Up Day', boyName: 'Outfit Day', tagline: "Style today's theme, the circle votes", boyTagline: "Gear up for today's theme, the circle votes" };
export { Poster } from './Poster';

const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
const card = { background: 'var(--cream)', boxShadow: RAISED, boxSizing: 'border-box' } as const;
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const STYLE_SECONDS = 60;

type View = 'home' | 'style' | 'vote' | 'hall';

/** Today's date key, rolling over at midnight while the game is open. */
function useDay() {
  const [day, setDay] = useState(dayKey);
  useEffect(() => { const t = setInterval(() => setDay(dayKey()), 30_000); return () => clearInterval(t); }, []);
  return day;
}

/** A box's height as it lays out (the stages size their avatar to the room they get). */
function useHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.clientHeight));
    ro.observe(el);
    setH(el.clientHeight);
    return () => ro.disconnect();
  }, []);
  return [ref, h] as const;
}

export function Game({ onExit }: { onExit: () => void }) {
  const cloud = useCloud(), profile = useProfile();
  const day = useDay(), theme = themeFor(day);
  const [data, , patch] = useDress(day);
  const [view, setView] = useState<View>('home');
  const [toast, setToast] = useState('');
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };

  const me = cloud.me ?? 'me';
  const base = profile?.look;
  const local = useMemo(readLocal, [day, view]);
  const online = data.status === 'ready';
  const mine = data.today.find((e) => e.user_id === me)?.look ?? (online ? undefined : local.entry);
  const myVote = data.votes.find((v) => v.day === day && v.voter === me)?.target ?? null;
  const [draft, setDraft] = useState<Look | undefined>(() => local.draft ?? mine ?? base);
  useEffect(() => { if (!draft && base) setDraft(local.draft ?? mine ?? base); }, [base]);
  const nameOf = (id: string) => (id === me ? profile?.name ?? 'You' : cloud.members.find((m) => m.user_id === id)?.name ?? 'A friend');

  const enter = async (look: Look) => {
    writeLocal({ draft: look });
    if (!online) {
      writeLocal({ entry: look });
      play('gift');
      say(data.status === 'missing' ? 'Saved on this phone · the server needs 010_dress_up.sql' : 'Saved on this phone · entries need your circle');
      setView('home');
      return;
    }
    const err = await submitEntry(look);
    if (err) { play('bump'); say(err); return; }
    writeLocal({ entry: look });
    patch((d) => ({ ...d, today: [...d.today.filter((e) => e.user_id !== me), { user_id: me, look, updated_at: new Date().toISOString() }] }));
    play('win');
    say(mine ? 'Look updated!' : 'Entered! Now vote for a favourite');
    setView('home');
  };

  const vote = async (target: string) => {
    if (!online) return say('Voting needs your circle');
    const next = target === myVote ? null : target;
    const before = data.votes;
    patch((d) => ({ ...d, votes: [...d.votes.filter((v) => !(v.day === day && v.voter === me)), ...(next ? [{ voter: me, target: next, day }] : [])] }));
    play(next ? 'coins' : 'tap');
    const err = await castVote(next);
    if (err) { patch((d) => ({ ...d, votes: before })); play('bump'); say(err); return; }
    if (next && !myVote) say(`You voted for ${nameOf(next)}!`);
  };

  return (
    <div class="screen" style={{ background: 'var(--bg)' }}>
      <div class="col" style={{ top: 'var(--top-shift, 0px)', bottom: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box' }}>
        {view === 'home' && <Home theme={theme} data={data} me={me} look={mine ?? draft ?? base} entered={!!mine} myVote={myVote} nameOf={nameOf}
          onExit={onExit} onStyle={() => { setDraft(local.draft ?? mine ?? base); setView('style'); }} onVote={() => setView('vote')} onHall={() => setView('hall')} />}
        {view === 'style' && draft && base && <StyleView theme={theme} look={myVote && mine ? mine : draft} base={base} entered={!!mine} locked={!!myVote}
          onLook={(l) => { setDraft(l); writeLocal({ draft: l }); }} onEnter={enter} onBack={() => setView('home')} />}
        {view === 'vote' && <VoteView theme={theme} data={data} me={me} day={day} myVote={myVote} entered={!!mine} nameOf={nameOf} onVote={vote} onBack={() => setView('home')} />}
        {view === 'hall' && <Hall data={data} me={me} day={day} nameOf={nameOf} onBack={() => setView('home')} />}
      </div>
      {toast && <div class="px-toast lk-pop-in" role="status">{toast}</div>}
    </div>
  );
}

// ---------- home: today's theme, your look, yesterday's crown ----------
type HomeProps = {
  theme: Theme; data: DressData; me: string; look?: Look; entered: boolean; myVote: string | null; nameOf: (id: string) => string;
  onExit: () => void; onStyle: () => void; onVote: () => void; onHall: () => void;
};
function Home({ theme, data, me, look, entered, myVote, nameOf, onExit, onStyle, onVote, onHall }: HomeProps) {
  const others = data.today.filter((e) => e.user_id !== me).length;
  const cloud = useCloud();
  return (
    <>
      <Header title={metaName(META)} sub={`Today: ${theme.name}`} onBack={onExit} backLabel="Back to Games"
        right={<button type="button" class="px-icon-btn" aria-label="Hall of crowns" onClick={onHall} style={{ width: '44px', height: '44px', background: '#FFE6A1' }}><Crown px={3} /></button>} />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '8px 20px 20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <YesterdayBanner data={data} nameOf={nameOf} onHall={onHall} />

        <div style={{ ...card, flex: 'none', overflow: 'hidden' }}>
          {look && (
            <Stage theme={theme} look={look} px={3} height={232} label={`Your look for ${theme.name}`}>
              <span style={{ position: 'absolute', left: '10px', top: '10px', display: 'flex', flexDirection: 'column', padding: '4px 8px 6px', background: 'var(--cream)', boxShadow: RAISED }}>
                <span style={{ fontSize: '10px', lineHeight: '12px', fontWeight: 700, letterSpacing: '1px', color: '#C06A8A' }}>TODAY'S THEME</span>
                <b style={{ fontSize: '18px', lineHeight: '22px' }}>{theme.name}</b>
              </span>
              <span style={{ position: 'absolute', right: '10px', top: '12px', padding: '2px 8px', fontSize: '12px', lineHeight: '18px', fontWeight: 700, background: entered ? '#C3E8D2' : '#FFE6A1', boxShadow: 'var(--ring-2)' }}>
                {myVote ? 'Locked in' : entered ? (data.status === 'ready' ? 'Entered' : 'Saved on phone') : 'Not entered'}
              </span>
            </Stage>
          )}
          <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: '10px', borderTop: `4px solid ${INK}` }}>
            <p style={{ margin: 0, fontSize: '15px', lineHeight: '20px', fontWeight: 600 }}>{theme.blurb}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', ...note }}>
              <span>Colour hint</span>
              {theme.hint.map((h) => <span key={h} title={h} style={{ width: '16px', height: '16px', background: hintHex(h), boxShadow: 'var(--ring-2)' }} />)}
              <span>{theme.hint.join(' · ')}</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
              <button type="button" class={`px-btn${entered ? '' : ' pink'}`} onClick={() => { play('tap'); onStyle(); }} style={{ flex: '1 1 0', height: '48px', fontSize: '18px' }}>
                {myVote ? 'See my look' : entered ? 'Restyle' : 'Style it'}
              </button>
              <button type="button" class={`px-btn${entered && !myVote ? ' pink' : ''}`} onClick={() => { play('tap'); onVote(); }} style={{ flex: '1 1 0', height: '48px', fontSize: '18px', gap: '8px' }}>
                <Heart on={!!myVote} px={3} />{myVote ? 'Results' : 'Vote'}
              </button>
            </div>
          </div>
        </div>

        <StatusCard data={data} others={others} circle={!!cloud.circle} />
        <p style={{ ...note, margin: 0 }}>
          A new theme every day. Style a copy of your look (your real look doesn't change), enter it, then vote for a favourite:
          names stay hidden until you vote, and voting locks your own look for the day. The most-voted look wins tomorrow's crown.
        </p>
      </div>
    </>
  );
}

function StatusCard({ data, others, circle }: { data: DressData; others: number; circle: boolean }) {
  const text =
    data.status === 'offline' ? (circle ? 'Can’t reach your circle right now.' : 'Offline: you can style and preview here. Entries and votes need your circle.')
      : data.status === 'missing' ? 'Dress-Up Day needs a server update (010_dress_up.sql). You can still style and preview.'
        : data.status === 'error' ? `Couldn’t load today’s looks: ${data.error ?? 'try again'}`
          : data.status === 'loading' ? null
            : others === 0 ? 'Nobody else has entered yet. Their looks appear here as they enter.'
              : `${others} ${others === 1 ? 'friend has' : 'friends have'} entered today.`;
  return (
    <div style={{ flex: 'none', minHeight: '56px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', background: 'var(--shade)', boxShadow: 'var(--ring-2)' }}>
      {text === null ? <Loader label="Loading today’s looks…" /> : <b style={{ fontSize: '14px', lineHeight: '18px' }}>{text}</b>}
    </div>
  );
}

/** Yesterday's winner, at the top of the game: crown, face, name and votes (ties share it). */
function YesterdayBanner({ data, nameOf, onHall }: { data: DressData; nameOf: (id: string) => string; onHall: () => void }) {
  const yday = yesterdayKey(), win = winners(data.votes, yday);
  if (data.status !== 'ready' || !win.ids.length) return null;
  const first = data.yesterday.find((e) => e.user_id === win.ids[0]);
  const names = win.ids.map(nameOf);
  return (
    <button type="button" onClick={onHall} aria-label={`Yesterday's crown: ${names.join(' and ')}. Open the Hall of crowns`}
      style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 12px', border: 0, borderRadius: 0, fontFamily: 'inherit', color: INK, textAlign: 'left', cursor: 'pointer', background: '#FFF1C2', boxShadow: RAISED }}>
      <span style={{ position: 'relative', flex: 'none', paddingTop: '10px' }}>
        <span style={{ position: 'absolute', left: '7px', top: '-6px', zIndex: 1 }}><Crown px={3} /></span>
        <Face look={first?.look} size={44} />
      </span>
      <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <span style={{ fontSize: '11px', lineHeight: '14px', fontWeight: 700, letterSpacing: '1px', color: '#B07A2A' }}>YESTERDAY'S CROWN · {themeFor(yday).name.toUpperCase()}</span>
        <b style={{ fontSize: '17px', lineHeight: '21px' }}>{names.join(' & ')} · {win.votes} {win.votes === 1 ? 'vote' : 'votes'}</b>
      </span>
    </button>
  );
}

// ---------- styling ----------
function StyleView({ theme, look, base, entered, locked, onLook, onEnter, onBack }: {
  theme: Theme; look: Look; base: Look; entered: boolean; locked: boolean; onLook: (l: Look) => void; onEnter: (l: Look) => void; onBack: () => void;
}) {
  const [left, setLeft] = useState(STYLE_SECONDS);
  useEffect(() => { const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t); }, []);
  const [busy, setBusy] = useState(false);
  const [box, h] = useHeight<HTMLDivElement>();
  const px = h >= 340 ? 4 : h >= 240 ? 3 : 2; // the avatar as big as the room allows (whole art pixels)
  const styled = { ...look, skin: base.skin }; // skin is always your own
  return (
    <>
      <Header title={locked ? 'Your look today' : 'Style your look'} sub={locked ? 'Locked in: you voted today' : `Theme: ${theme.name}`} onBack={onBack} backLabel="Back to Dress-Up Day" />
      <div ref={box} style={{ flex: '1 1 auto', minHeight: '140px', margin: '4px 20px 0', ...card, overflow: 'hidden' }}>
        {h > 0 && <Stage theme={theme} look={styled} px={px} height={h} label={`Your look for ${theme.name}`}>
          {!locked && <><span role="timer" aria-label={left ? `${left} seconds left, no rush` : 'Time is up'}
            style={{ position: 'absolute', right: '10px', top: '10px', display: 'flex', alignItems: 'center', gap: '6px', padding: '2px 8px', fontSize: '13px', lineHeight: '18px', fontWeight: 700, background: left ? 'var(--cream)' : '#FFE6A1', boxShadow: 'var(--ring-2)' }}>
            {left ? `0:${String(left).padStart(2, '0')}` : 'Time’s up! Enter when ready'}
          </span>
          <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, height: '4px', width: `${(left / STYLE_SECONDS) * 100}%`, background: 'var(--pink-dark)', transition: 'width 1s steps(2)' }} /></>}
        </Stage>}
      </div>
      {locked ? (
        <p style={{ ...note, flex: 'none', margin: '18px 20px 0' }}>You've voted today, so your look is locked in. Come back tomorrow for a new theme!</p>
      ) : (
        <div style={{ flex: 'none', marginTop: '14px' }}><Styler look={styled} onLook={onLook} hint={theme.hint} /></div>
      )}
      <div style={{ flex: 'none', display: 'flex', gap: '12px', padding: '20px 20px 0' }}>
        <button type="button" class="px-btn" disabled={locked} onClick={() => { play('shoo'); onLook(base); }} style={{ flex: '0 0 120px', height: '48px', fontSize: '17px' }}>My look</button>
        <button type="button" class="px-btn pink" disabled={locked || busy} onClick={async () => { setBusy(true); await onEnter(styled); setBusy(false); }} style={{ flex: '1 1 auto', height: '48px', fontSize: '18px' }}>
          {busy ? 'Sending…' : entered ? 'Update my entry' : 'Enter this look'}
        </button>
      </div>
    </>
  );
}

// ---------- voting ----------
function VoteView({ theme, data, me, day, myVote, entered, nameOf, onVote, onBack }: {
  theme: Theme; data: DressData; me: string; day: string; myVote: string | null; entered: boolean; nameOf: (id: string) => string; onVote: (id: string) => void; onBack: () => void;
}) {
  const list = useMemo(() => shuffled(data.today, `${day}:${me}`), [data.today, day, me]);
  const counts = tally(data.votes, day), voted = !!myVote;
  const top = Math.max(0, ...Object.values(counts));
  const voters = data.votes.filter((v) => v.day === day).length;
  return (
    <>
      <Header title={voted ? 'Today’s looks' : 'Vote'} sub={voted ? `${voters} ${voters === 1 ? 'vote' : 'votes'} so far · ${theme.name}` : 'Tap a heart on your favourite'} onBack={onBack} backLabel="Back to Dress-Up Day" />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '8px 20px 20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {data.status === 'loading' ? <Loader label="Loading today’s looks…" />
          : data.status !== 'ready' ? <Empty text={data.status === 'missing' ? 'Voting needs a server update (010_dress_up.sql).' : 'Voting needs your circle. You can still style and preview your look.'} />
            : list.filter((e) => e.user_id !== me).length === 0 ? <Empty text="Nobody else has entered yet. Looks appear here as friends enter (come back later!)." />
              : (
                <>
                  {!voted && <p style={{ ...note, margin: 0 }}>Names are hidden until you vote.{entered ? ' Voting locks your own look for today.' : ' You haven’t entered: voting locks today’s entry, so enter first if you’d like to.'}</p>}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '20px 16px' }}>
                    {list.map((e, i) => <EntryCard key={e.user_id} tag={`Look ${'ABCDEFGH'[i]}`} theme={theme} entry={e} mineEntry={e.user_id === me} picked={myVote === e.user_id} revealed={voted}
                      name={nameOf(e.user_id)} votes={counts[e.user_id] ?? 0} leading={voted && top > 0 && counts[e.user_id] === top} onVote={() => onVote(e.user_id)} />)}
                  </div>
                  {voted && <p style={{ ...note, margin: 0 }}>Changed your mind? Tap another heart. Tap your heart again to take your vote back. Voting closes at midnight; the crown goes to the most-voted look.</p>}
                </>
              )}
      </div>
    </>
  );
}

function EntryCard({ tag, theme, entry, mineEntry, picked, revealed, name, votes, leading, onVote }: {
  tag: string; theme: Theme; entry: Entry; mineEntry: boolean; picked: boolean; revealed: boolean; name: string; votes: number; leading: boolean; onVote: () => void;
}) {
  const who = mineEntry ? 'You' : revealed ? name : tag;
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: picked ? `0 -4px 0 0 var(--pink-dark), 0 4px 0 0 var(--pink-dark), -4px 0 0 0 var(--pink-dark), 4px 0 0 0 var(--pink-dark), 0 10px 0 0 ${INK}` : RAISED }}>
      <Stage theme={theme} look={entry.look} px={2} height={150} crown={leading} label={`${who}'s look`} />
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 8px 8px 10px', borderTop: `4px solid ${INK}` }}>
        <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <b style={{ fontSize: '15px', lineHeight: '19px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: revealed || mineEntry ? INK : 'var(--ink-2)' }}>{who}</b>
          {revealed && <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>{votes} {votes === 1 ? 'vote' : 'votes'}</span>}
        </span>
        {mineEntry ? (
          <span style={{ flex: 'none', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: 'var(--ink-2)' }}>yours</span>
        ) : (
          <button type="button" class="px-icon-btn" aria-pressed={picked} aria-label={picked ? `Your vote: ${who}. Tap to take it back` : `Vote for ${who}`} onClick={onVote}
            style={{ flex: 'none', width: '44px', height: '44px', background: picked ? 'var(--pink-light)' : 'var(--cream)' }}>
            <Heart on={picked} px={4} />
          </button>
        )}
      </div>
    </div>
  );
}

const Empty = ({ text }: { text: string }) => (
  <div style={{ ...card, padding: '20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', textAlign: 'center' }}>
    <Heart on={false} px={5} />
    <b style={{ fontSize: '16px', lineHeight: '21px' }}>{text}</b>
  </div>
);

// ---------- results: yesterday in full, and the Hall of crowns ----------
function Hall({ data, me, day, nameOf, onBack }: { data: DressData; me: string; day: string; nameOf: (id: string) => string; onBack: () => void }) {
  const cloud = useCloud(), profile = useProfile();
  const yday = yesterdayKey(), ytheme = themeFor(yday);
  const counts = tally(data.votes, yday), win = winners(data.votes, yday);
  const yList = [...data.yesterday].sort((a, b) => (counts[b.user_id] ?? 0) - (counts[a.user_id] ?? 0));
  const hall = crowns(data.votes, day);
  const people = (cloud.members.length ? cloud.members.map((m) => ({ id: m.user_id, name: m.name, look: m.look })) : profile ? [{ id: me, name: profile.name, look: profile.look }] : [])
    .map((p) => ({ ...p, n: hall[p.id] ?? 0 })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  return (
    <>
      <Header title="Hall of crowns" sub="Days each friend has won" onBack={onBack} backLabel="Back to Dress-Up Day" />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '8px 20px 20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {data.status !== 'ready' && <Empty text={data.status === 'loading' ? 'Loading…' : data.status === 'missing' ? 'The Hall needs a server update (010_dress_up.sql).' : 'The Hall of crowns needs your circle.'} />}
        {data.status === 'ready' && (
          <div style={{ ...card, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', background: '#FFF1C2', borderBottom: `4px solid ${INK}` }}>
              <span style={{ fontSize: '11px', lineHeight: '14px', fontWeight: 700, letterSpacing: '1px', color: '#B07A2A' }}>YESTERDAY · {ytheme.name.toUpperCase()}</span>
              <b style={{ display: 'block', fontSize: '17px', lineHeight: '22px' }}>{win.ids.length ? `${win.ids.map(nameOf).join(' & ')} won the crown` : yList.length ? 'No votes, so no crown' : 'Nobody entered'}</b>
            </div>
            {yList.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', padding: '12px', overflowX: 'auto', scrollbarWidth: 'none' }}>
                {yList.map((e) => (
                  <div key={e.user_id} style={{ flex: 'none', width: '104px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', boxShadow: 'var(--ring-2)', overflow: 'hidden' }}>
                    <Stage theme={ytheme} look={e.look} px={2} height={136} crown={win.ids.includes(e.user_id)} alive={false} />
                    <b style={{ fontSize: '13px', lineHeight: '16px', maxWidth: '96px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nameOf(e.user_id)}</b>
                    <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)', marginBottom: '6px' }}>{counts[e.user_id] ?? 0} {(counts[e.user_id] ?? 0) === 1 ? 'vote' : 'votes'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {people.length > 0 && (
          <div style={{ ...card, padding: '6px 14px' }}>
            {people.map((p, i) => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 0', borderTop: i ? '2px solid var(--shade)' : 0 }}>
                <Face look={p.look} size={40} />
                <b style={{ flex: '1 1 auto', minWidth: 0, fontSize: '16px', lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.id === me ? `${p.name} (you)` : p.name}</b>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '18px', fontWeight: 700 }}><Crown px={2} dim={!p.n} />× {p.n}</span>
              </div>
            ))}
          </div>
        )}
        <p style={{ ...note, margin: 0 }}>A day's crown goes to the most-voted look; a tie shares it.</p>
      </div>
    </>
  );
}
