// Doodle Guess's screens: the waiting room (who's here, rounds, Start), the turn (the drawer paints and the rest guess),
// the reveal between turns and the podium. The protocol lives in live.ts; the canvas in Canvas.tsx.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { InvitePicker } from '../../ui/InvitePicker';
import { Loader } from '../../ui/icons';
import { ReactionBar, ReactionBubble, useReaction } from '../../ui/Reactions';
import { Header } from '../../ui/wrap/Wrap';
import { Face, note, R2, RAISED } from '../memory/bits';
import { applyStroke, Canvas, type Cells, COLOURS, newCells } from './Canvas';
import { type Board, type Guess, inviteText, joinRoom, MAX_PLAYERS, type Player, type Room, type Stroke } from './live';

export type Acts = Pick<ReturnType<typeof joinRoom>, 'start' | 'again' | 'setRounds' | 'pick' | 'guess' | 'stroke' | 'clear' | 'react'>;
const SCALE = 5; // 64 × 48 cells → 320 × 240 px, inside a 390-wide phone

export function RoomScreen({ room, host, onExit, say }: { room: string; host: boolean; onExit: () => void; say: (m: string) => void }) {
  const [st, setSt] = useState<Room | null>(null);
  const cells = useRef<Cells>(newCells());
  const [version, setVersion] = useState(0);
  const api = useRef<ReturnType<typeof joinRoom> | null>(null);
  useEffect(() => {
    const a = joinRoom(room, host, setSt, (s: Stroke | null) => { if (s) applyStroke(cells.current, s); else cells.current = newCells(); setVersion((v) => v + 1); });
    api.current = a;
    return () => a.leave();
  }, [room]);
  const acts: Acts = {
    start: () => api.current?.start(), again: () => api.current?.again(), setRounds: (n) => api.current?.setRounds(n), pick: (w) => api.current?.pick(w),
    guess: (t) => api.current?.guess(t), stroke: (s) => api.current?.stroke(s), clear: () => { cells.current = newCells(); setVersion((v) => v + 1); api.current?.clear(); },
    react: (k) => api.current?.react(k),
  };
  return <RoomView room={room} st={st} acts={acts} cells={cells.current} version={version} onExit={onExit} say={say} />;
}

/** Everything drawn from the room state (so the screens can also be shown with made-up states). */
export function RoomView({ room, st, acts, cells, version, onExit, say }: { room: string; st: Room | null; acts: Acts; cells: Cells; version: number; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const me = cloud.me ?? 'me';
  const faces = useMemo(() => new Map(cloud.members.map((m) => [m.user_id, m])), [cloud.members]);
  const [inviting, setInviting] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  // the clock ticks the screen along
  const [, setNow] = useState(0);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  // sounds for the moments that matter
  const prev = useRef<Board | null>(null);
  useEffect(() => {
    const b = st?.board, p = prev.current;
    if (b && p) {
      if (b.phase === 'draw' && p.phase !== 'draw') play('plant');
      if (b.got.length > p.got.length && b.turn === p.turn) play(b.got[b.got.length - 1] === me ? 'win' : 'coins');
      if (b.phase === 'over' && p.phase !== 'over') play('harvest');
    }
    prev.current = b ?? null;
  }, [st?.board]);

  if (!st) return <><Header title="Doodle Guess" sub="Joining…" onBack={onExit} /><Loader label="Joining the room…" /></>;
  if (st.status === 'joining') return <><Header title="Doodle Guess" sub={`Room ${room}`} onBack={onExit} /><Loader label="Joining the room…" /></>;
  if (st.status !== 'ready') {
    const why = st.status === 'closed' ? 'This room has closed: the host left.' : st.status === 'full' ? `This room is full (${MAX_PLAYERS} already drawing).` : 'Live rooms need the internet and your circle.';
    return <><Header title="Doodle Guess" onBack={onExit} /><div style={{ margin: '20px', ...card }}><p style={{ margin: 0, fontSize: '16px', lineHeight: '21px', fontWeight: 600 }}>{why}</p><button type="button" class="px-btn pink" onClick={onExit} style={{ marginTop: '14px', width: '100%', height: '48px', fontSize: '18px' }}>Back</button></div></>;
  }
  const b = st.board, host = st.host, drawer = b.drawer === me, left = Math.max(0, Math.ceil((b.endsAt - Date.now()) / 1000));
  const name = (id: string) => (id === me ? 'You' : st.players.find((p) => p.id === id)?.name ?? faces.get(id)?.name ?? 'Friend');
  const leave = () => { if (b.phase === 'lobby' || b.phase === 'over') onExit(); else setConfirmLeave(true); };

  const PlayerRow = ({ p, extra }: { p: Player; extra?: preact.ComponentChildren }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 8px', background: p.id === me ? 'var(--pink-light)' : 'var(--cream-2)', boxShadow: R2, opacity: p.here ? 1 : 0.55 }}>
      <span style={{ position: 'relative', flex: 'none', display: 'flex' }}><Face look={faces.get(p.id)?.look} size={32} /><Bubble react={st.react} id={p.id} /></span>
      <b style={{ flex: '1 1 auto', fontSize: '16px' }}>{name(p.id)}{p.host ? ' (host)' : ''}{!p.here ? ' · away' : ''}</b>
      {extra}
    </div>
  );

  // ---------- the waiting room ----------
  if (b.phase === 'lobby') {
    const scoresShown = Object.keys(b.scores).length > 0;
    return (
      <>
        <Header title="Doodle Guess" sub={`Room ${room} · ${b.players.length} of ${MAX_PLAYERS}`} onBack={leave} />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '4px 20px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={card}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {st.players.map((p) => <PlayerRow key={p.id} p={p} extra={scoresShown ? <span style={{ fontWeight: 700 }}>{b.scores[p.id] ?? 0}</span> : undefined} />)}
            </div>
            {b.players.length < 2 && <p style={{ ...note, margin: '10px 0 0' }}>Waiting for a friend. Send an invite, or they can join from Games.</p>}
          </div>
          {host && (
            <div style={card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ flex: '1 1 auto', fontSize: '15px', fontWeight: 700 }}>Everyone draws</span>
                {([1, 2] as const).map((n) => <button key={n} type="button" class={`px-btn${b.roundsEach === n ? ' pink' : ''}`} onClick={() => { play('tap'); acts.setRounds(n); }} style={{ height: '40px', padding: '0 14px', fontSize: '15px' }}>{n === 1 ? 'once' : 'twice'}</button>)}
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" class="px-btn" onClick={() => setInviting(true)} style={{ flex: '1 1 0', height: '48px', fontSize: '16px' }}>+ Invite</button>
            {host
              ? <button type="button" class="px-btn pink" disabled={b.players.length < 2} onClick={() => { play('tap'); acts.start(); }} style={{ flex: '1 1 0', height: '48px', fontSize: '18px' }}>Start</button>
              : <span style={{ flex: '1 1 0', ...note, alignSelf: 'center', textAlign: 'center' }}>The host starts the game</span>}
          </div>
        </div>
        {inviting && <InvitePicker title="Who do you invite?" text={inviteText(room)} onClose={() => setInviting(false)} onSent={(who) => say(who ? `Invite sent to ${who}!` : "Couldn't send the invite.")} />}
      </>
    );
  }

  // ---------- the podium ----------
  if (b.phase === 'over') {
    const order = [...b.players].sort((x, y) => (b.scores[y] ?? 0) - (b.scores[x] ?? 0));
    return (
      <>
        <Header title="Doodle Guess" sub="Game over" onBack={onExit} />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '4px 20px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ ...card, textAlign: 'center' }}>
            <b style={{ fontSize: '22px', lineHeight: '26px' }}>{order[0] === me ? 'You win!' : `${name(order[0])} wins!`}</b>
          </div>
          <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {order.map((id, i) => <PlayerRow key={id} p={st.players.find((p) => p.id === id) ?? { id, name: name(id), here: true, host: false }} extra={<span style={{ fontWeight: 700, fontSize: '18px' }}>{i === 0 ? '🏆 ' : ''}{b.scores[id] ?? 0}</span>} />)}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" class="px-btn" onClick={onExit} style={{ flex: '1 1 0', height: '48px', fontSize: '16px' }}>Leave</button>
            {host ? <button type="button" class="px-btn pink" onClick={() => { play('tap'); acts.again(); }} style={{ flex: '1 1 0', height: '48px', fontSize: '18px' }}>Play again</button> : <span style={{ flex: '1 1 0', ...note, alignSelf: 'center', textAlign: 'center' }}>The host can start another</span>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}><ReactionBar compact onReact={(k) => { play('tap'); acts.react(k); }} /></div>
        </div>
      </>
    );
  }

  // ---------- a turn: pick, draw / guess, reveal ----------
  const blanks = b.word ? b.word.split(' ').map((w) => '_ '.repeat(w.length).trim()).join('   ') : '';
  const showWord = drawer || b.phase === 'between';
  return (
    <>
      <Header title={b.phase === 'between' ? 'The word was…' : drawer ? 'You draw!' : `${name(b.drawer)} draws`} sub={`Turn ${b.turn + 1} of ${b.players.length * b.roundsEach} · ${b.phase === 'draw' ? `${left}s` : b.phase === 'pick' ? 'choosing a word' : 'next turn soon'}`} onBack={leave}
        right={<span style={{ display: 'flex', gap: '4px' }}>{st.players.filter((p) => p.here).slice(0, 6).map((p) => <span key={p.id} style={{ position: 'relative', display: 'flex', opacity: b.got.includes(p.id) || p.id === b.drawer ? 1 : 0.5 }}><Face look={faces.get(p.id)?.look} size={22} /><Bubble react={st.react} id={p.id} />{b.got.includes(p.id) && <span style={{ position: 'absolute', right: '-3px', bottom: '-3px', width: '10px', height: '10px', background: '#8ED07A', boxShadow: 'var(--ring-2)' }} />}</span>)}</span>} />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '0 0 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
        <div role="status" style={{ height: '24px', fontSize: '18px', lineHeight: '24px', fontWeight: 700, letterSpacing: '1px' }}>{showWord ? b.word : blanks}</div>
        {b.phase === 'pick' && drawer ? (
          <div style={{ ...card, width: '320px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <b style={{ fontSize: '16px' }}>Pick a word to draw · {left}s</b>
            {b.options.map((w) => <button key={w} type="button" class="px-btn pink" onClick={() => { play('tap'); acts.pick(w); }} style={{ height: '48px', fontSize: '18px' }}>{w}</button>)}
          </div>
        ) : b.phase === 'pick' ? (
          <div style={{ ...card, width: '320px', boxSizing: 'border-box', textAlign: 'center' }}><Loader label={`${name(b.drawer)} is picking a word…`} /></div>
        ) : (
          <Canvas cells={cells} version={version} scale={SCALE} colour={colourIdx} size={brushSize} onDraw={drawer && b.phase === 'draw' ? (s) => acts.stroke(s) : undefined} />
        )}
        {b.phase === 'draw' && drawer && <Palette colour={colourIdx} size={brushSize} onColour={(c) => { play('tap'); setColour(c); }} onSize={(s) => { play('tap'); setBrush(s); }} onClear={() => { play('bump'); acts.clear(); }} />}
        {b.phase === 'draw' && !drawer && (b.got.includes(me)
          ? <div style={{ ...card, width: '320px', boxSizing: 'border-box', textAlign: 'center', fontWeight: 700 }}>You got it! Wait for the others…</div>
          : <GuessBox onGuess={(t) => acts.guess(t)} />)}
        <Feed feed={st.feed} turn={b.turn} name={name} />
        <ReactionBar compact onReact={(k) => { play('tap'); acts.react(k); }} />
      </div>
      {confirmLeave && (
        <>
          <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} onClick={() => setConfirmLeave(false)} />
          <div class="lk-sheet lk-pop-in" role="dialog" aria-label="Leave the game?">
            <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>Leave the game?</h2>
            <p style={{ ...note, margin: '8px 0 14px' }}>{host ? 'You are the host: the room closes for everyone.' : 'The others carry on without you.'}</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" class="px-btn" onClick={() => setConfirmLeave(false)} style={{ flex: '1 1 0', height: '44px', fontSize: '16px' }}>Stay</button>
              <button type="button" class="px-btn pink" onClick={onExit} style={{ flex: '1 1 0', height: '44px', fontSize: '16px' }}>Leave</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

// the drawer's tools are the view's own little state
let colourIdx = 0, brushSize = 2;
const setColour = (c: number) => { colourIdx = c; };
const setBrush = (s: number) => { brushSize = s; };

function Palette({ colour, size, onColour, onSize, onClear }: { colour: number; size: number; onColour: (c: number) => void; onSize: (s: number) => void; onClear: () => void }) {
  const [, bump] = useState(0);
  return (
    <div style={{ width: '320px', display: 'flex', alignItems: 'center', gap: '6px' }}>
      {COLOURS.map((c, i) => <button key={c} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={colour === i} onClick={() => { onColour(i); bump((n) => n + 1); }} style={{ width: '26px', height: '26px', padding: 0, border: 0, borderRadius: 0, background: c, boxShadow: colour === i ? 'var(--ring-4)' : 'var(--ring-2)', transform: colour === i ? 'translateY(-2px)' : undefined }} />)}
      <span style={{ flex: '1 1 auto' }} />
      {[1, 2, 3].map((s) => <button key={s} type="button" aria-label={`Brush ${s}`} aria-pressed={size === s} onClick={() => { onSize(s); bump((n) => n + 1); }} style={{ width: '26px', height: '26px', padding: 0, border: 0, borderRadius: 0, background: size === s ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ width: `${4 + s * 4}px`, height: `${4 + s * 4}px`, background: 'var(--ink)' }} /></button>)}
      <button type="button" class="px-btn" onClick={onClear} style={{ height: '28px', padding: '0 8px', fontSize: '13px' }}>Clear</button>
    </div>
  );
}

function GuessBox({ onGuess }: { onGuess: (t: string) => void }) {
  const [text, setText] = useState('');
  const sendIt = () => { const t = text.trim(); if (!t) return; onGuess(t); setText(''); play('tap'); };
  return (
    <div style={{ width: '320px', display: 'flex', gap: '8px' }}>
      <label class="px-field" style={{ flex: '1 1 auto', height: '44px' }}>
        <input type="text" value={text} placeholder="Your guess…" maxLength={30} autoComplete="off" autoCapitalize="none" enterKeyHint="send"
          onInput={(e) => setText((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') sendIt(); }} />
      </label>
      <button type="button" class="px-btn pink" onClick={sendIt} style={{ height: '44px', padding: '0 16px', fontSize: '16px' }}>Guess</button>
    </div>
  );
}

function Feed({ feed, turn, name }: { feed: Guess[]; turn: number; name: (id: string) => string }) {
  const rows = feed.filter((g) => g.turn === turn).slice(-5).reverse();
  if (!rows.length) return null;
  return (
    <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
      {rows.map((g, i) => <span key={`${g.at}-${i}`} style={{ fontSize: '14px', lineHeight: '18px', fontWeight: g.right ? 700 : 600, color: g.right ? '#4E9E4E' : 'var(--ink-2)', padding: '2px 8px', background: g.right ? '#E6F6EC' : 'var(--cream)', boxShadow: R2 }}>{g.right ? `${name(g.id)} got it!` : `${name(g.id)}: ${g.text}`}</span>)}
    </div>
  );
}

function Bubble({ react, id }: { react: Room['react']; id: string }) {
  return <ReactionBubble r={useReaction(react, id)} left={18} top={-14} />;
}

const card = { background: 'var(--cream)', boxShadow: RAISED, padding: '14px', boxSizing: 'border-box' } as const;
