// The live race screens (decision 73c): the lobby (level, racers, Start), a 3-2-1 countdown over the board, the race
// itself with everyone's progress bars on top, and the podium when you finish (it keeps filling in as friends finish).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { play } from '../../lib/sound';
import { sendMessage, useCloud } from '../../state/cloud';
import { ALL_LEVELS, isOpen, levelById, load, type Puzzle, WORLD1 } from '../../wrap/engine';
import { inviteText, joinRace, MAX_RACERS, type Race, type Racer } from '../../wrap/race';
import { InvitePicker } from '../InvitePicker';
import { ReactionBar, ReactionBubble, useReaction } from '../Reactions';
import { Loader, PixelIcon } from '../icons';
import { Board, boardSize } from './Board';
import { Play } from './Wrap';

const INK = 'var(--ink)';
const R2 = 'var(--ring-2)';
const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const BACK = ['...XX', '..XX.', '.XX..', 'XX...', '.XX..', '..XX.', '...XX'];
const TROPHY = ['XXXXXXX', 'XYYCYYX', '.XYYYX.', '..XYX..', '...X...', '..XXX..', '.XXXXX.'];
const clock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Levels a host can pick: the ones they have opened. */
export const raceLevels = () => ALL_LEVELS.filter(isOpen);

function Face({ id, size }: { id: string; size: number }) {
  const cloud = useCloud();
  const look = cloud.members.find((m) => m.user_id === id)?.look;
  return <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: R2 }}>{look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}</span>;
}

/** Choose a level: any you have opened, or a surprise. */
export function LevelPicker({ onPick, onClose }: { onPick: (p: Puzzle) => void; onClose: () => void }) {
  const levels = raceLevels();
  return (
    <>
      <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} onClick={onClose} />
      <div class="lk-sheet lk-pop-in" role="dialog" aria-label="Pick the race's level">
        <h2 style={{ margin: 0, fontSize: '22px', lineHeight: '26px' }}>Which level?</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px', marginTop: '12px', maxHeight: '360px', overflowY: 'auto', padding: '4px' }}>
          <button type="button" class="px-btn pink" onClick={() => onPick(levels[Math.floor(Math.random() * levels.length)])} style={{ height: '48px', fontSize: '16px' }}>Surprise me</button>
          {levels.map((l) => <button key={l.id} type="button" class="px-btn" onClick={() => onPick(l)} style={{ height: '48px', fontSize: '15px' }}>{l.id} · {l.name}</button>)}
        </div>
        <button type="button" class="px-btn" onClick={onClose} style={{ width: '100%', height: '44px', fontSize: '16px', marginTop: '12px' }}>Cancel</button>
      </div>
    </>
  );
}

export function RaceScreen({ room, level, host, onExit, say }: { room: string; level: string; host: boolean; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const [race, setRace] = useState<Race | null>(null);
  const api = useRef<ReturnType<typeof joinRace> | null>(null);
  useEffect(() => {
    const a = joinRace(room, level, host, setRace);
    api.current = a;
    return () => a.leave();
  }, [room]);
  const [picking, setPicking] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [now, setNow] = useState(Date.now());
  const posted = useRef(-1);

  const racing = race && race.status === 'ready' && race.phase !== 'lobby';
  useEffect(() => { // a clock for the countdown and the race timer
    if (!racing) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [racing]);
  const puzzle = race ? levelById(race.level) ?? WORLD1[0] : WORLD1[0];
  const thumb = useMemo(() => load(puzzle), [puzzle]);
  const me = race?.racers.find((r) => r.id === cloud.me);
  const count = race ? Math.ceil((race.startAt - now) / 1000) : 0;
  const lastCount = useRef(0);
  useEffect(() => { if (race?.phase === 'countdown' && count !== lastCount.current && count > 0 && count <= 3) { lastCount.current = count; play('tap'); } }, [count]);

  // the winner tells the circle
  useEffect(() => {
    if (!race || !me?.doneMs || posted.current === race.round) return;
    const first = race.racers.filter((r) => r.doneMs !== undefined).sort((a, b) => a.doneMs! - b.doneMs!)[0];
    if (first?.id !== me.id) return;
    posted.current = race.round;
    void sendMessage(`🏆 I won the race on ${puzzle.id} · ${puzzle.name} in ${me.moves} moves (${clock(me.doneMs)})!`, 'group');
  }, [race]);

  if (!race || race.status === 'joining') return <><Top title="Live race" sub="Joining…" onBack={onExit} /><Loader label="Joining the race…" /></>;
  const ended = { closed: 'This race has ended. Start a new one from With friends.', full: `This race is full (${MAX_RACERS} racers).`, error: "Couldn't reach the race. Check your connection and try again." } as const;
  if (race.status in ended) return (
    <>
      <Top title="Live race" onBack={onExit} />
      <div style={{ margin: 'auto 20px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', textAlign: 'center' }}>
        <b style={{ fontSize: '18px', lineHeight: '24px' }}>{ended[race.status as keyof typeof ended]}</b>
        <button type="button" class="px-btn pink" onClick={onExit} style={{ height: '48px', padding: '0 24px', fontSize: '18px' }}>Back</button>
      </div>
    </>
  );

  const racers = race.racers.filter((r) => !r.left || race.phase !== 'lobby');
  const hostName = race.racers.find((r) => r.host)?.name ?? 'the host';

  if (race.status === 'started' || race.phase === 'lobby') {
    const { w, h } = boardSize(thumb.board), k = Math.min(70 / w, 70 / h);
    return (
      <>
        <Top title="Live race" sub={race.status === 'started' ? 'Already racing: you join the next round' : host ? 'Waiting for friends' : `Waiting for ${hostName} to start`} onBack={onExit} />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '8px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '14px', background: 'var(--cream)', boxShadow: RAISED }}>
            <div style={{ width: '76px', height: '76px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--pink-light)', boxShadow: R2 }}><Board board={thumb.board} state={thumb.state} scale={k} /></div>
            <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <b style={{ fontSize: '18px', lineHeight: '22px' }}>{puzzle.id} · {puzzle.name}</b>
              <span style={note}>{host ? 'You pick the level; everyone plays the same one.' : `${hostName} picks the level.`}</span>
            </div>
            {host && <button type="button" class="px-btn" onClick={() => setPicking(true)} style={{ height: '40px', padding: '0 12px', fontSize: '15px' }}>Change</button>}
          </div>
          <b style={{ fontSize: '17px' }}>Racers ({racers.length} of {MAX_RACERS})</b>
          {racers.map((r) => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
              <span style={{ position: 'relative', flex: 'none', display: 'flex' }}><Face id={r.id} size={44} /><LobbyReaction react={race.react} id={r.id} /></span>
              <b style={{ flex: '1 1 auto', fontSize: '17px' }}>{r.id === cloud.me ? 'You' : r.name}{r.host ? ' (host)' : ''}</b>
              <span style={{ padding: '2px 8px', background: '#C3E8D2', boxShadow: R2, fontSize: '13px', fontWeight: 700 }}>Ready</span>
            </div>
          ))}
          {host && (
            <button type="button" class="px-btn" onClick={() => setInviting(true)} style={{ height: '52px', fontSize: '16px' }}>+ Invite again</button>
          )}
          <span style={note}>Invites arrive as a card in the group chat. {host ? 'You can start as soon as 2 racers are here.' : 'The race starts when the host taps Start.'}</span>
          <ReactionBar onReact={(k) => { play('tap'); api.current?.react(k); }} />
        </div>
        {host && (
          <div style={{ flex: 'none', padding: '12px 20px 0' }}>
            <button type="button" class="px-btn pink" disabled={racers.length < 2} onClick={() => api.current?.start()} style={{ width: '100%', height: '52px', fontSize: '20px' }}>{racers.length < 2 ? 'Waiting for a racer…' : 'Start race'}</button>
          </div>
        )}
        {picking && <LevelPicker onClose={() => setPicking(false)} onPick={(p) => { setPicking(false); api.current?.setLevel(p.id); }} />}
        {inviting && <InvitePicker title="Invite again" text={inviteText(room, puzzle)} onClose={() => setInviting(false)} onSent={(who) => say(who ? `Invite sent to ${who}!` : "Couldn't send the invite.")} />}
      </>
    );
  }

  // racing (and the countdown before it)
  const elapsed = race.phase === 'racing' ? now - race.startAt : 0;
  const total = thumb.state.boxes.length;
  const done = race.racers.filter((r) => r.doneMs !== undefined).sort((a, b) => a.doneMs! - b.doneMs!);
  const top = (
    <div style={{ flex: 'none', padding: '6px 20px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button type="button" class="px-icon-btn" aria-label="Leave the race" onClick={onExit} style={{ width: '40px', height: '40px' }}><PixelIcon grid={BACK} colours={{ X: INK }} px={3} /></button>
        <b style={{ flex: '1 1 auto', fontSize: '20px', lineHeight: '24px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Race · {puzzle.name}</b>
        <span role="timer" style={{ padding: '2px 8px', background: '#FFE6A1', boxShadow: R2, fontSize: '15px', fontWeight: 700 }}>{clock(me?.doneMs ?? elapsed)}</span>
      </div>
      {racers.map((r) => <Bar key={r.id} r={r} total={total} me={r.id === cloud.me} place={done.indexOf(r) + 1} react={race.react} />)}
      <ReactionBar compact onReact={(k) => { play('tap'); api.current?.react(k); }} />
    </div>
  );
  return (
    <>
      <Play key={`${race.round}-${puzzle.id}`} puzzle={puzzle} mode={{ kind: 'level' }} onBack={onExit} onNext={() => {}} say={say}
        race={{ top, frozen: race.phase === 'countdown', onMove: (w, m) => api.current?.report(w, m), onSolved: (m) => api.current?.report(total, m, Date.now() - race.startAt) }} />
      {race.phase === 'countdown' && count > 0 && (
        <div aria-live="assertive" class="lk-pop-in" key={count} style={{ position: 'absolute', left: 0, right: 0, top: '42%', textAlign: 'center', fontSize: '96px', lineHeight: '96px', fontWeight: 700, color: 'var(--cream)', textShadow: '6px 0 0 var(--ink), -6px 0 0 var(--ink), 0 6px 0 var(--ink), 0 -6px 0 var(--ink), 0 10px 0 var(--ink)', pointerEvents: 'none', zIndex: 60 }}>{count}</div>
      )}
      {me?.doneMs !== undefined && <Results race={race} done={done} total={total} host={host} onRematch={() => api.current?.start()} onExit={onExit} />}
    </>
  );
}

function Top({ title, sub, onBack }: { title: string; sub?: string; onBack: () => void }) {
  return (
    <div style={{ flex: 'none', height: '64px', display: 'flex', alignItems: 'center', gap: '12px', padding: '0 20px' }}>
      <button type="button" class="px-icon-btn" aria-label="Back" onClick={onBack} style={{ width: '44px', height: '44px' }}><PixelIcon grid={BACK} colours={{ X: INK }} px={3} /></button>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h1 style={{ margin: 0, fontSize: '24px', lineHeight: '28px' }}>{title}</h1>
        {sub && <span style={note}>{sub}</span>}
      </div>
    </div>
  );
}

function Bar({ r, total, me, place, react }: { r: Racer; total: number; me: boolean; place: number; react: Race['react'] }) {
  const bubble = useReaction(react, r.id);
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 8px', background: me ? 'var(--pink-light)' : 'var(--cream)', boxShadow: R2, opacity: r.left ? 0.5 : 1 }}>
      <ReactionBubble r={bubble} left={28} top={-18} />
      <Face id={r.id} size={26} />
      <b style={{ width: '70px', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{me ? 'You' : r.name}</b>
      <div style={{ flex: '1 1 auto', height: '12px', background: 'var(--shade-4)', boxShadow: R2 }}><div style={{ width: `${(100 * r.wrapped) / total}%`, height: '100%', background: 'var(--pink-dark)' }} /></div>
      <span style={{ width: '74px', textAlign: 'right', fontSize: '13px', fontWeight: 700 }}>{place ? `#${place} · ${r.moves}` : r.left ? 'left' : `${r.wrapped}/${total} · ${r.moves}`}</span>
    </div>
  );
}

function Results({ race, done, total, host, onRematch, onExit }: { race: Race; done: Racer[]; total: number; host: boolean; onRematch: () => void; onExit: () => void }) {
  const cloud = useCloud();
  const still = race.racers.filter((r) => r.doneMs === undefined);
  const winner = done[0];
  const order = [done[1], done[0], done[2]]; // the podium: 2nd, 1st, 3rd
  const heights = [110, 150, 76];
  const bg = ['var(--pink-light)', '#FFE6A1', 'var(--shade-4)'];
  return (
    <>
      <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} />
      <div class="lk-pop-in" role="dialog" aria-label="Race results" style={{ position: 'absolute', left: '16px', right: '16px', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '20px 16px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink)', zIndex: 70 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <PixelIcon grid={TROPHY} colours={{ X: INK, Y: '#FFD86A', C: 'var(--cream)' }} px={5} />
          <h2 style={{ margin: 0, fontSize: '24px', lineHeight: '28px' }}>{winner?.id === cloud.me ? 'You win!' : `${winner?.name} wins!`}</h2>
        </div>
        <div style={{ width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '8px', minHeight: '220px' }}>
          {order.map((r, i) => r ? (
            <div key={r.id} style={{ width: '96px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <Face id={r.id} size={48} />
              <b style={{ fontSize: '14px', maxWidth: '96px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.id === cloud.me ? 'You' : r.name}</b>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ink-2)' }}>{r.moves} moves · {clock(r.doneMs!)}</span>
              <div style={{ width: '96px', height: `${heights[i]}px`, display: 'flex', justifyContent: 'center', paddingTop: '6px', boxSizing: 'border-box', background: bg[i], boxShadow: 'var(--ring-4)', fontSize: '26px', fontWeight: 700 }}>{i === 1 ? 1 : i === 0 ? 2 : 3}</div>
            </div>
          ) : <div key={i} style={{ width: '96px' }} />)}
        </div>
        {still.length > 0 && <span style={note}>Still wrapping: {still.map((r) => `${r.name} ${r.wrapped}/${total}${r.left ? ' (left)' : ''}`).join(', ')}</span>}
        {host
          ? <button type="button" class="px-btn pink" onClick={onRematch} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Rematch</button>
          : <span style={{ ...note, textAlign: 'center' }}>The host can start a rematch: stay here to play again.</span>}
        <button type="button" class="px-btn" onClick={onExit} style={{ width: '100%', height: '44px', fontSize: '17px' }}>Leave the race</button>
      </div>
    </>
  );
}

function LobbyReaction({ react, id }: { react: Race['react']; id: string }) {
  return <ReactionBubble r={useReaction(react, id)} left={34} top={-16} />;
}
