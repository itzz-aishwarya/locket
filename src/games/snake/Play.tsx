// Snake Royale's screens: solo (you against three bots, the sim on this phone) and the live room (waiting room,
// countdown, the round from the host's frames, the standings). Both draw the same Arena.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { useProfile } from '../../state/profile';
import { InvitePicker } from '../../ui/InvitePicker';
import { Loader } from '../../ui/icons';
import { ReactionBar, ReactionBubble, useReaction } from '../../ui/Reactions';
import { Header } from '../../ui/wrap/Wrap';
import { Face, note, R2, RAISED } from '../memory/bits';
import { submitScore } from '../scores';
import { Arena, Pad, SEAT_COLOURS } from './Arena';
import { type Dir, newWorld, standings, steer, step, tickMs, type World } from './engine';
import { BOT_NAMES, botId, frameOf, inviteText, isBotId, joinRoom, MAX_PLAYERS, type Room } from './live';

export const SCORE_ID = 'snake';
const card = { background: 'var(--cream)', boxShadow: RAISED, padding: '14px', boxSizing: 'border-box' } as const;
const useKeys = (onSteer: (d: Dir) => void) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const d = ({ ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' } as Record<string, Dir>)[e.key]; if (d) { e.preventDefault(); onSteer(d); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
};

// ---------- solo ----------
export function Solo({ onBack, onBoard }: { onBack: () => void; onBoard: () => void }) {
  const profile = useProfile(), cloud = useCloud();
  const me = cloud.me ?? 'me';
  const world = useRef<World | null>(null);
  const [frame, setFrame] = useState(() => frameOf(newWorld([{ id: me, bot: false }, { id: botId(0), bot: true }, { id: botId(1), bot: true }, { id: botId(2), bot: true }], Date.now() % 100000 + 3)));
  const [phase, setPhase] = useState<'ready' | 'count' | 'play' | 'over'>('ready');
  const [count, setCount] = useState(3);
  const [best, setBest] = useState(0);
  const timer = useRef(0);
  const faces = useMemo(() => new Map<string, Look | undefined>([[me, profile?.look]]), [profile?.look]);
  const start = () => {
    const w = newWorld([{ id: me, bot: false }, { id: botId(0), bot: true }, { id: botId(1), bot: true }, { id: botId(2), bot: true }], Date.now() % 100000 + 3);
    world.current = w; setFrame(frameOf(w)); setPhase('count'); setCount(3); play('tap');
    let n = 3;
    const cd = () => { n--; if (n > 0) { setCount(n); play('tap'); timer.current = setTimeout(cd, 800) as unknown as number; } else { setPhase('play'); play('plant'); tick(); } };
    timer.current = setTimeout(cd, 800) as unknown as number;
  };
  const tick = () => {
    const w = world.current; if (!w) return;
    step(w);
    for (const e of w.events) { if (e.e === 'eat' && e.id === me) play(e.gold ? 'gift' : 'coins'); if (e.e === 'die' && e.id === me) play('bump'); }
    setFrame(frameOf(w));
    const mine = w.snakes.find((s) => s.id === me)!;
    if (w.over || !mine.alive) { setPhase('over'); play(standings(w)[0].id === me ? 'win' : 'harvest'); submitScore(SCORE_ID, 'all', mine.score); setBest((b) => Math.max(b, mine.score)); return; }
    timer.current = setTimeout(tick, tickMs(w.tick)) as unknown as number;
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const onSteer = (d: Dir) => { if (world.current && phase === 'play') steer(world.current, me, d); };
  useKeys(onSteer);
  const mine = frame.snakes.find((s) => s.id === me)!;
  const alive = frame.snakes.filter((s) => s.alive).length;
  return (
    <>
      <Header title="Snake Royale" sub={phase === 'play' ? `${alive} slithering · ${mine.score} points` : 'You against three bots'} onBack={onBack} />
      <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '0 0 8px' }}>
        <div style={{ position: 'relative' }}>
          <Arena frame={frame} faces={faces} onSteer={onSteer} />
          {phase === 'count' && <span class="on-scene-title lk-pop-in" key={count} style={{ position: 'absolute', left: 0, right: 0, top: '40%', textAlign: 'center', fontSize: '64px', lineHeight: '70px', fontWeight: 700 }}>{count}</span>}
          {phase === 'ready' && (
            <div style={{ ...card, position: 'absolute', left: '24px', right: '24px', top: '120px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <b style={{ fontSize: '20px', lineHeight: '24px', textAlign: 'center' }}>Last snake slithering wins</b>
              <span style={note}>Swipe (or use the arrows) to steer. Petals grow you one, gold stars three. Walls and snakes — yours too — end your run. A point a tick, 10 a petal, 30 a star.</span>
              <button type="button" class="px-btn pink" onClick={start} style={{ height: '48px', fontSize: '18px' }}>Play</button>
              <button type="button" class="px-btn" onClick={onBoard} style={{ height: '44px', fontSize: '16px' }}>Leaderboard</button>
            </div>
          )}
          {phase === 'over' && (
            <div style={{ ...card, position: 'absolute', left: '24px', right: '24px', top: '100px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <b style={{ fontSize: '20px', lineHeight: '24px', textAlign: 'center' }}>{standings(world.current!)[0].id === me ? 'You win!' : mine.alive ? 'Round over' : 'Out!'}</b>
              {standings(world.current!).map((s, i) => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 8px', background: s.id === me ? 'var(--pink-light)' : 'var(--cream-2)', boxShadow: R2 }}>
                  <span style={{ width: '14px', height: '14px', background: SEAT_COLOURS[s.seat][0], boxShadow: 'var(--ring-2)' }} />
                  <b style={{ flex: '1 1 auto' }}>{i + 1}. {s.id === me ? 'You' : BOT_NAMES[Number(s.id.slice(4))]}</b><span style={{ fontWeight: 700 }}>{s.score}</span>
                </div>
              ))}
              {best > 0 && <span style={{ ...note, textAlign: 'center' }}>Best this sitting: {best}</span>}
              <button type="button" class="px-btn pink" onClick={start} style={{ height: '48px', fontSize: '18px' }}>Play again</button>
            </div>
          )}
        </div>
        <Pad onSteer={onSteer} />
      </div>
    </>
  );
}

// ---------- live ----------
export type Acts = Pick<ReturnType<typeof joinRoom>, 'start' | 'again' | 'setFill' | 'steer' | 'react'>;
export function RoomScreen({ room, host, onExit, say }: { room: string; host: boolean; onExit: () => void; say: (m: string) => void }) {
  const [st, setSt] = useState<Room | null>(null);
  const api = useRef<ReturnType<typeof joinRoom> | null>(null);
  useEffect(() => { const a = joinRoom(room, host, setSt); api.current = a; return () => a.leave(); }, [room]);
  const acts: Acts = { start: () => api.current?.start(), again: () => api.current?.again(), setFill: (f) => api.current?.setFill(f), steer: (d) => api.current?.steer(d), react: (k) => api.current?.react(k) };
  return <RoomView room={room} st={st} acts={acts} onExit={onExit} say={say} />;
}

export function RoomView({ room, st, acts, onExit, say }: { room: string; st: Room | null; acts: Acts; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud(), profile = useProfile();
  const me = cloud.me ?? 'me';
  const faces = useMemo(() => { const m = new Map<string, Look | undefined>(cloud.members.map((x) => [x.user_id, x.look])); m.set(me, profile?.look); return m; }, [cloud.members, profile?.look]);
  const [inviting, setInviting] = useState(false);
  const [, setNow] = useState(0);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, []);
  useKeys((d) => acts.steer(d));
  // sounds from what changed
  const prevAlive = useRef<string[]>([]);
  useEffect(() => {
    const f = st?.frame; if (!f) return;
    const alive = f.snakes.filter((s) => s.alive).map((s) => s.id);
    if (prevAlive.current.includes(me) && !alive.includes(me)) play('bump');
    prevAlive.current = alive;
  }, [st?.frame?.tick]);
  useEffect(() => { if (st?.phase === 'playing' && st.frame?.tick === 1) play('plant'); if (st?.phase === 'over') play(st.results?.[0]?.id === me ? 'win' : 'harvest'); }, [st?.phase]);

  if (!st || st.status === 'joining') return <><Header title="Snake Royale" sub={`Room ${room}`} onBack={onExit} /><Loader label="Joining the room…" /></>;
  if (st.status !== 'ready') {
    const why = st.status === 'closed' ? 'This room has closed: the host left.' : st.status === 'full' ? 'This room is full (four already slithering).' : 'Live rooms need the internet and your circle.';
    return <><Header title="Snake Royale" onBack={onExit} /><div style={{ margin: '20px', ...card }}><p style={{ margin: 0, fontSize: '16px', lineHeight: '21px', fontWeight: 600 }}>{why}</p><button type="button" class="px-btn pink" onClick={onExit} style={{ marginTop: '14px', width: '100%', height: '48px', fontSize: '18px' }}>Back</button></div></>;
  }
  const name = (id: string) => (id === me ? 'You' : isBotId(id) ? BOT_NAMES[Number(id.slice(4))] : st.players.find((p) => p.id === id)?.name ?? 'Friend');
  const Row = ({ id, seat, extra, here = true, host: h = false }: { id: string; seat: number; extra?: preact.ComponentChildren; here?: boolean; host?: boolean }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 8px', background: id === me ? 'var(--pink-light)' : 'var(--cream-2)', boxShadow: R2, opacity: here ? 1 : 0.55 }}>
      <span style={{ width: '14px', height: '14px', background: SEAT_COLOURS[seat % 4][0], boxShadow: 'var(--ring-2)' }} />
      <span style={{ position: 'relative', flex: 'none', display: 'flex' }}><Face look={faces.get(id)} size={28} /><ReactionBubble r={useReaction(st.react, id)} left={16} top={-14} /></span>
      <b style={{ flex: '1 1 auto', fontSize: '16px' }}>{name(id)}{h ? ' (host)' : ''}{!here ? ' · away' : ''}</b>
      {extra}
    </div>
  );

  if (st.phase === 'lobby' || st.phase === 'over') {
    const results = st.results;
    return (
      <>
        <Header title="Snake Royale" sub={st.phase === 'over' ? 'Round over' : `Room ${room} · ${st.players.length} of ${MAX_PLAYERS}`} onBack={onExit} />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '4px 20px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {results && (
            <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <b style={{ fontSize: '20px', lineHeight: '24px', textAlign: 'center' }}>{results[0].id === me ? 'You win!' : `${name(results[0].id)} wins!`}</b>
              {results.map((r, i) => <Row key={r.id} id={r.id} seat={st.players.find((p) => p.id === r.id)?.seat ?? i} extra={<span style={{ fontWeight: 700, fontSize: '18px' }}>{i === 0 ? '🏆 ' : ''}{r.score}</span>} />)}
            </div>
          )}
          {!results && (
            <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {st.players.map((p) => <Row key={p.id} id={p.id} seat={p.seat} here={p.here} host={p.host} />)}
              {st.players.length < 2 && !st.fill && <p style={{ ...note, margin: '6px 0 0' }}>Waiting for a friend. Send an invite, or they can join from Games.</p>}
            </div>
          )}
          {st.host && (
            <div style={{ ...card, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ flex: '1 1 auto', fontSize: '15px', fontWeight: 700 }}>Fill empty seats with bots</span>
              <button type="button" role="switch" aria-checked={st.fill} onClick={() => { play('tap'); acts.setFill(!st.fill); }} style={{ width: '44px', height: '22px', padding: 0, border: 0, borderRadius: 0, background: st.fill ? 'var(--pink-dark)' : 'var(--shade-3)', boxShadow: R2, position: 'relative' }}><span style={{ position: 'absolute', left: st.fill ? '24px' : '4px', top: '3px', width: '16px', height: '16px', background: 'var(--cream)', boxShadow: R2 }} /></button>
            </div>
          )}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" class="px-btn" onClick={() => (st.phase === 'over' ? onExit() : setInviting(true))} style={{ flex: '1 1 0', height: '48px', fontSize: '16px' }}>{st.phase === 'over' ? 'Leave' : '+ Invite'}</button>
            {st.host
              ? <button type="button" class="px-btn pink" disabled={!st.fill && st.players.filter((p) => p.here).length < 2} onClick={() => { play('tap'); if (st.phase === 'over') acts.again(); else acts.start(); }} style={{ flex: '1 1 0', height: '48px', fontSize: '18px' }}>{st.phase === 'over' ? 'Play again' : 'Start'}</button>
              : <span style={{ flex: '1 1 0', ...note, alignSelf: 'center', textAlign: 'center' }}>{st.phase === 'over' ? 'The host can start another' : 'The host starts the round'}</span>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}><ReactionBar compact onReact={(k) => { play('tap'); acts.react(k); }} /></div>
        </div>
        {inviting && <InvitePicker title="Who do you invite?" text={inviteText(room)} onClose={() => setInviting(false)} onSent={(who) => say(who ? `Invite sent to ${who}!` : "Couldn't send the invite.")} />}
      </>
    );
  }

  const left = Math.max(0, Math.ceil((st.startAt - Date.now()) / 1000));
  const mine = st.frame?.snakes.find((s) => s.id === me);
  const alive = st.frame?.snakes.filter((s) => s.alive).length ?? 0;
  return (
    <>
      <Header title="Snake Royale" sub={st.phase === 'countdown' ? 'Get ready…' : `${alive} slithering · ${mine?.score ?? 0} points${mine && !mine.alive ? ' · out' : ''}`} onBack={onExit}
        right={<span style={{ display: 'flex', gap: '4px' }}>{st.players.map((p) => <span key={p.id} style={{ position: 'relative', display: 'flex', opacity: st.frame?.snakes.find((s) => s.id === p.id)?.alive === false ? 0.4 : 1 }}>{isBotId(p.id) ? <span style={{ width: '22px', height: '22px', background: SEAT_COLOURS[p.seat][0], boxShadow: 'var(--ring-2)' }} /> : <Face look={faces.get(p.id)} size={22} />}<ReactionBubble r={useReaction(st.react, p.id)} left={12} top={-14} /></span>)}</span>} />
      <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '0 0 8px' }}>
        <div style={{ position: 'relative' }}>
          <Arena frame={st.frame} faces={faces} onSteer={(d) => acts.steer(d)} />
          {st.phase === 'countdown' && <span class="on-scene-title lk-pop-in" key={left} style={{ position: 'absolute', left: 0, right: 0, top: '40%', textAlign: 'center', fontSize: '64px', lineHeight: '70px', fontWeight: 700 }}>{left || 'GO'}</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Pad onSteer={(d) => acts.steer(d)} />
          <ReactionBar compact onReact={(k) => { play('tap'); acts.react(k); }} />
        </div>
      </div>
    </>
  );
}
