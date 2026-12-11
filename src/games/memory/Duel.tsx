// The duel screens: the waiting room (room code, who's here, board size, Start), the game (both players on top, whose turn
// it is, the shared board) and the result (winner, pairs each, Rematch / Leave). The protocol lives in live.ts.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { play } from '../../lib/sound';
import { sendMessage, useCloud } from '../../state/cloud';
import { ReactionBar, ReactionBubble, useReaction } from '../../ui/Reactions';
import { Loader } from '../../ui/icons';
import { Header } from '../../ui/wrap/Wrap';
import { Card, FLIP_MS, picName } from './Card';
import { DIM, Face, note, R2, RAISED, SEAT_COLOUR, TINT } from './bits';
import { type Board, type Duel, inviteText, joinDuel, type Player, type Seat } from './live';
import { SIZE_IDS, SIZES, type SizeId } from './engine';
import { Grid } from './Grid';

export type DuelActs = Pick<ReturnType<typeof joinDuel>, 'flip' | 'start' | 'reopen' | 'setSize' | 'react'>;

export function DuelScreen({ room, host, size, onExit, say }: { room: string; host: boolean; size: SizeId; onExit: () => void; say: (m: string) => void }) {
  const [duel, setDuel] = useState<Duel | null>(null);
  const api = useRef<ReturnType<typeof joinDuel> | null>(null);
  useEffect(() => {
    const a = joinDuel(room, host, size, setDuel);
    api.current = a;
    return () => a.leave();
  }, [room]);
  const acts: DuelActs = {
    flip: (i) => api.current?.flip(i), start: (n) => api.current?.start(n), reopen: () => api.current?.reopen(), setSize: (n) => api.current?.setSize(n),
    react: (k) => api.current?.react(k),
  };
  return <DuelView room={room} host={host} duel={duel} acts={acts} onExit={onExit} say={say} />;
}

/** The duel as it stands (drawn from the room state, so it can also be shown with made-up states). */
export function DuelView({ room, host, duel, acts, onExit, say }: { room: string; host: boolean; duel: Duel | null; acts: DuelActs; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const faces = useMemo(() => new Map(cloud.members.map((m) => [m.user_id, m])), [cloud.members]);

  // sounds, from what changed on the shared board
  const prev = useRef<Board | null>(null);
  useEffect(() => {
    const b = duel?.board, p = prev.current;
    prev.current = b ?? null;
    if (!b || !p || !duel) return;
    if (b.round !== p.round && b.phase === 'playing') { play('unlock'); return; }
    if (b.up.length > p.up.length) play('tap');
    if (b.scores[0] + b.scores[1] > p.scores[0] + p.scores[1]) setTimeout(() => play('coins'), FLIP_MS);
    if (b.phase === 'over' && p.phase !== 'over') setTimeout(() => play(b.scores[duel.seat] >= b.scores[1 - duel.seat] ? 'win' : 'gift'), FLIP_MS + 500);
    else if (b.phase === 'playing' && b.turn !== p.turn && b.turn === duel.seat) play('step');
  }, [duel?.board.seq, duel?.board.round]);

  const other = duel?.players.find((p) => p.seat !== duel.seat);
  const wasHere = useRef(false);
  useEffect(() => { // a friendly word when the other player comes and goes
    if (!other) return;
    if (other.here && !wasHere.current && duel?.board.phase === 'lobby' && host) { play('message'); say(`${other.name} joined!`); }
    wasHere.current = other.here;
  }, [other?.here, other?.id]);

  const title = `Duel · room ${room}`;
  if (!duel || duel.status === 'joining') return <><Header title={title} sub="Joining…" onBack={onExit} /><Loader label="Joining the duel…" /></>;
  if (duel.status !== 'ready') {
    const hostName = duel.players.find((p) => p.seat === 0)?.name;
    const msg = duel.status === 'full' ? 'Two friends are already duelling in this room. Start your own from the menu!'
      : duel.status === 'error' ? "Couldn't reach the duel. Check your connection and try again."
        : duel.board.round > 0 && hostName ? `${hostName} left the duel. Thanks for playing!` : `Room ${room} isn't open any more. Ask for a new code, or start your own duel.`;
    return (
      <>
        <Header title={title} onBack={onExit} />
        <div style={{ margin: 'auto 24px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', textAlign: 'center' }}>
          <b style={{ fontSize: '18px', lineHeight: '24px' }}>{msg}</b>
          <button type="button" class="px-btn pink" onClick={onExit} style={{ height: '48px', padding: '0 24px', fontSize: '18px' }}>Back to the menu</button>
        </div>
      </>
    );
  }

  const b = duel.board, me = duel.seat;
  const nameOf = (p?: Player) => (p ? (p.id === cloud.me ? 'You' : p.name) : '…');
  const seatName = (s: Seat) => nameOf(duel.players.find((p) => p.seat === s));
  const otherHere = !!other?.here;

  if (b.phase === 'lobby') {
    const { cols, rows } = SIZES[b.size];
    return (
      <>
        <Header title="Duel" sub={host ? (otherHere ? 'Ready when you are' : 'Waiting for a friend') : `Waiting for ${seatName(0)} to start`} onBack={onExit} backLabel="Leave the duel" />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '8px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', background: 'var(--cream)', boxShadow: RAISED }}>
            <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto' }}>
              <span style={note}>Room code</span>
              <b aria-label={`Room ${[...room].join(' ')}`} style={{ fontSize: '34px', lineHeight: '40px', letterSpacing: '6px' }}>{room}</b>
            </div>
            {host && <button type="button" class="px-btn" onClick={() => { void sendMessage(inviteText(room), 'group').then((ok) => say(ok ? 'Invite sent to the group chat!' : "Couldn't send the invite.")); }} style={{ height: '48px', padding: '0 14px', fontSize: '15px' }}>Invite again</button>}
          </div>
          <b style={{ fontSize: '17px' }}>Players</b>
          {([0, 1] as Seat[]).map((s) => {
            const p = duel.players.find((x) => x.seat === s && x.here);
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: p ? 'var(--cream)' : '#F6EBF0', boxShadow: 'var(--ring-4)' }}>
                {p ? <Face look={faces.get(p.id)?.look} size={44} /> : <span style={{ width: '44px', height: '44px', boxShadow: R2, background: 'var(--shade-4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '20px', color: 'var(--ink-2)' }}>?</span>}
                <b style={{ flex: '1 1 auto', fontSize: '17px', color: p ? 'var(--ink)' : 'var(--ink-2)' }}>{p ? `${nameOf(p)}${s === 0 ? ' (host)' : ''}` : 'Waiting for a friend…'}</b>
                {p && <span style={{ padding: '2px 8px', background: '#C3E8D2', boxShadow: R2, fontSize: '13px', fontWeight: 700 }}>Ready</span>}
              </div>
            );
          })}
          <b style={{ fontSize: '17px' }}>Board</b>
          {host ? (
            <div style={{ display: 'flex', gap: '10px', padding: '0 4px' }}>
              {SIZE_IDS.map((s) => (
                <button key={s} type="button" class={`px-btn${b.size === s ? ' pink' : ''}`} aria-pressed={b.size === s} onClick={() => acts.setSize(s)} style={{ flex: '1 1 0', height: '56px', flexDirection: 'column', gap: 0 }}>
                  <span style={{ fontSize: '16px' }}>{SIZES[s].cols} × {SIZES[s].rows}</span><span style={{ fontSize: '12px', fontWeight: 600 }}>{s / 2} pairs</span>
                </button>
              ))}
            </div>
          ) : <span style={{ fontSize: '16px', fontWeight: 700 }}>{cols} × {rows} · {b.size / 2} pairs</span>}
          <span style={note}>Take turns turning two cards over. Find a pair and you keep it and go again; miss and it's your friend's turn. Most pairs wins!{host ? ` Friends join from Games › Memory Locket with code ${room}.` : ''}</span>
        </div>
        {host && (
          <div style={{ flex: 'none', padding: '12px 20px 0' }}>
            <button type="button" class="px-btn pink" disabled={!otherHere} onClick={() => acts.start()} style={{ width: '100%', height: '52px', fontSize: '20px' }}>{otherHere ? 'Start' : 'Waiting for a friend…'}</button>
          </div>
        )}
      </>
    );
  }

  // playing, and the result over the finished board
  const myTurn = b.phase === 'playing' && b.turn === me;
  const canTap = myTurn && b.up.length < 2 && otherHere;
  const { cols, rows } = SIZES[b.size];
  const pairs = b.size / 2, left = pairs - b.scores[0] - b.scores[1];
  const status = !otherHere ? `${nameOf(other)} left the duel.` : b.phase === 'over' ? 'All pairs found!'
    : b.up.length === 2 && b.deck[b.up[0]] !== b.deck[b.up[1]] ? (myTurn ? 'Not a pair…' : 'Missed! Your turn next.')
      : myTurn ? 'Your turn: turn over two cards' : `${seatName(b.turn)}'s turn…`;
  return (
    <>
      <Header title="Duel" sub={`${cols} × ${rows} · ${left} pairs left`} onBack={onExit} backLabel="Leave the duel" />
      <div style={{ flex: 'none', display: 'flex', gap: '12px', padding: '2px 24px 14px' }}>
        {([0, 1] as Seat[]).map((s) => {
          const p = duel.players.find((x) => x.seat === s), on = b.phase === 'playing' && b.turn === s;
          return (
            <div key={s} style={{ flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 8px', background: on ? TINT[s] : 'var(--cream)', boxShadow: on ? `var(--ring-4), 0 0 0 8px ${SEAT_COLOUR[s]}` : 'var(--ring-4)', opacity: p?.here === false ? 0.55 : 1 }}>
              <span style={{ position: 'relative', flex: 'none', display: 'flex' }}><Face look={p ? faces.get(p.id)?.look : undefined} size={36} />{p && <PlayerReaction react={duel.react} id={p.id} />}</span>
              <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <b style={{ fontSize: '14px', lineHeight: '17px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nameOf(p)}</b>
                <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{p?.here === false ? 'Left' : on ? 'Playing' : s === 0 ? 'Host' : 'Guest'}</span>
              </span>
              <b aria-label={`${b.scores[s]} pairs`} style={{ fontSize: '24px', lineHeight: '28px', padding: '0 4px', background: SEAT_COLOUR[s], boxShadow: R2 }}>{b.scores[s]}</b>
            </div>
          );
        })}
      </div>
      <Grid cols={cols} rows={rows}>
        {(w, h) => b.deck.map((pic, i) => {
          const o = b.owner[i] ?? -1, open = o !== -1 || b.up.includes(i);
          return <Card key={`${b.round}-${i}`} pic={pic} up={open} w={w} h={h} faces={faces} tint={o === -1 ? undefined : TINT[o as Seat]}
            label={open ? `Card ${i + 1}: ${picName(pic, faces)}${o === -1 ? '' : `, found by ${seatName(o as Seat)}`}` : `Card ${i + 1}, face down`}
            onTap={canTap && !open ? () => acts.flip(i) : undefined} />;
        })}
      </Grid>
      <div role="status" style={{ flex: 'none', margin: '12px 24px 0', minHeight: '24px', textAlign: 'center', fontSize: '17px', lineHeight: '22px', fontWeight: 700, color: myTurn ? 'var(--pink-dark)' : 'var(--ink)' }}>{status}</div>
      <div style={{ flex: 'none', margin: '10px 24px 0' }}><ReactionBar compact onReact={(k) => { play('tap'); acts.react(k); }} /></div>

      {!otherHere && b.phase === 'playing' && (
        <>
          <div class="lk-dim" style={DIM} />
          <div class="lk-sheet" role="dialog" aria-label="Your friend left" style={{ alignItems: 'center', textAlign: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>{nameOf(other)} left the duel</h2>
            <span style={note}>Maybe their phone went to sleep. If they come back with the same room code, the game carries on.</span>
            {host && <button type="button" class="px-btn" onClick={() => acts.reopen()} style={{ width: '100%', height: '48px', fontSize: '16px' }}>Back to the waiting room</button>}
            <button type="button" class="px-btn pink" onClick={onExit} style={{ width: '100%', height: '48px', fontSize: '16px' }}>Leave</button>
          </div>
        </>
      )}
      {b.phase === 'over' && <Result board={b} me={me} host={host} otherHere={otherHere} seatName={seatName}
        onRematch={() => acts.start()} onLobby={() => acts.reopen()} onLeave={onExit} />}
    </>
  );
}

function Result({ board: b, me, host, otherHere, seatName, onRematch, onLobby, onLeave }: { board: Board; me: Seat; host: boolean; otherHere: boolean; seatName: (s: Seat) => string; onRematch: () => void; onLobby: () => void; onLeave: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShow(true), FLIP_MS + 600); return () => clearTimeout(t); }, [b.round]);
  if (!show) return null;
  const mine = b.scores[me], theirs = b.scores[1 - me];
  const head = mine > theirs ? 'You win!' : mine < theirs ? `${seatName((1 - me) as Seat)} wins!` : "It's a draw!";
  return (
    <>
      <div class="lk-dim" style={DIM} />
      <div class="lk-sheet" role="dialog" aria-label="Duel result" style={{ alignItems: 'center', textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '26px', lineHeight: '30px' }}>{head}</h2>
        <div style={{ display: 'flex', gap: '12px', width: '100%', padding: '4px 8px', boxSizing: 'border-box' }}>
          {([0, 1] as Seat[]).map((s) => (
            <div key={s} style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 4px', background: TINT[s], boxShadow: 'var(--ring-4)' }}>
              <b style={{ fontSize: '15px', lineHeight: '18px', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seatName(s)}</b>
              <b style={{ fontSize: '30px', lineHeight: '36px' }}>{b.scores[s]}</b>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-2)' }}>{b.scores[s] === 1 ? 'pair' : 'pairs'}</span>
            </div>
          ))}
        </div>
        {!otherHere && <span style={note}>Your friend has left.</span>}
        {host ? (
          otherHere ? <button type="button" class="px-btn pink" onClick={onRematch} style={{ width: '100%', height: '52px', fontSize: '18px' }}>Rematch</button>
            : <button type="button" class="px-btn pink" onClick={onLobby} style={{ width: '100%', height: '52px', fontSize: '17px' }}>Wait for another friend</button>
        ) : otherHere && <span style={{ fontSize: '15px', fontWeight: 700 }}>Waiting for {seatName(0)} to call a rematch…</span>}
        <button type="button" class="px-btn" onClick={onLeave} style={{ width: '100%', height: '48px', fontSize: '16px' }}>Leave</button>
      </div>
    </>
  );
}

/** The newest reaction from one player, floating beside their face. */
function PlayerReaction({ react, id }: { react: Duel['react']; id: string }) {
  return <ReactionBubble r={useReaction(react, id)} left={26} top={-16} />;
}
