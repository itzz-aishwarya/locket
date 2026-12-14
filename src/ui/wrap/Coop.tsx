// Co-op (decision 73d): two of you on one board, each moving your own avatar (you block each other, so you have to work
// together). A room like the race's: the host picks the level and starts; then both play, and undo / restart are shared.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { play } from '../../lib/sound';
import { useCloud } from '../../state/cloud';
import { type Coop, coopText, joinCoop } from '../../wrap/coop';
import { InvitePicker } from '../InvitePicker';
import { ReactionBar, ReactionBubble, useReaction } from '../Reactions';
import { ALL_LEVELS, type Dir, duoStart, isOpen, levelById, load, replay, starsFor, walkPath, worldOf, WORLD1 , words } from '../../wrap/engine';
import { Loader, PixelIcon } from '../icons';
import { Board, boardSize, CELL, PAD } from './Board';
import { LevelPicker } from './Race';
import { G, Header, KEYS, PadBtn, Stars } from './Wrap';

const R2 = 'var(--ring-2)';
const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
const ink = { X: 'var(--ink)' };

function Face({ id, size }: { id: string; size: number }) {
  const look = useCloud().members.find((m) => m.user_id === id)?.look;
  return <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: R2 }}>{look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}</span>;
}

export function CoopScreen({ room, level, host, onExit, say }: { room: string; level: string; host: boolean; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const [st, setSt] = useState<Coop | null>(null);
  const api = useRef<ReturnType<typeof joinCoop> | null>(null);
  useEffect(() => { const a = joinCoop(room, level, host, setSt); api.current = a; return () => a.leave(); }, [room]);
  const [picking, setPicking] = useState(false);
  const [inviting, setInviting] = useState(false);

  const puzzle = (st && levelById(st.level)) || WORLD1[0];
  const { board, state } = useMemo(() => load(puzzle), [puzzle]);
  const start = useMemo(() => duoStart(board, state), [board, state]);
  const duo = useMemo(() => replay(board, start, st?.acts ?? []), [board, start, st?.acts]);
  const seat = host ? 0 : 1;
  const wrappedNow = duo.boxes.filter((i) => board.spots.has(i)).length;
  const solved = wrappedNow === duo.boxes.length;

  // sounds for everyone's moves
  const prev = useRef(duo);
  useEffect(() => {
    const p = prev.current; prev.current = duo;
    if (duo.moves <= p.moves) return;
    const was = p.boxes.filter((i) => board.spots.has(i)).length;
    if (solved) play('win'); else if (wrappedNow > was) play('wrap'); else play(duo.boxes.some((b, i) => b !== p.boxes[i]) ? 'push' : 'step');
  }, [duo]);

  // tap to walk (around gifts and your friend), tap a gift next to you or swipe to push
  const auto = useRef(0);
  useEffect(() => () => clearInterval(auto.current), []);
  const step = (d: Dir) => { clearInterval(auto.current); if (st?.playing && !solved) api.current?.move(d); };
  const run = (dirs: Dir[]) => {
    clearInterval(auto.current);
    const left = dirs.slice();
    const go = () => { const d = left.shift(); if (d) api.current?.move(d); else clearInterval(auto.current); };
    go();
    if (left.length) auto.current = window.setInterval(go, 110);
  };
  const tap = (cell: number) => {
    if (!st?.playing || solved) return;
    const me = duo.pos[seat], mate = duo.pos[1 - seat];
    const mx = me % board.w, my = Math.floor(me / board.w), cx = cell % board.w, cy = Math.floor(cell / board.w);
    if (duo.boxes.includes(cell)) {
      if (Math.abs(cx - mx) + Math.abs(cy - my) === 1) step(cx > mx ? 'r' : cx < mx ? 'l' : cy > my ? 'd' : 'u'); else play('bump');
      return;
    }
    if (!board.inside.has(cell) || cell === mate) return;
    const path = walkPath(board, [...duo.boxes, mate], me, cell);
    if (path) run(path); else play('bump');
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const d = KEYS[e.key]; if (d) { e.preventDefault(); step(d); } else if (e.key === 'z' || e.key === 'Backspace') api.current?.undo(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const area = useRef<HTMLDivElement>(null), boardEl = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const size = boardSize(board);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / size.w, el.clientHeight / size.h, 1.5));
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, [size.w, size.h, st?.playing]);
  const drag = useRef<{ x: number; y: number; x0: number; y0: number; swiped: boolean } | null>(null);
  const onMove = (e: PointerEvent) => {
    const o = drag.current;
    if (!o) return;
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
    step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
    drag.current = { ...o, x: e.clientX, y: e.clientY, swiped: true };
  };
  const onUp = (e: PointerEvent) => {
    const o = drag.current;
    drag.current = null;
    if (!o || o.swiped || Math.hypot(e.clientX - o.x0, e.clientY - o.y0) > 12 || !boardEl.current) return;
    const r = boardEl.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * size.w / CELL), y = Math.floor((((e.clientY - r.top) / r.height) * size.h - PAD) / CELL);
    if (x >= 0 && y >= 0 && x < board.w && y < board.h) tap(y * board.w + x);
  };

  if (!st || st.status === 'joining') return <><Header title="Play together" sub="Joining…" onBack={onExit} /><Loader label="Joining your friend…" /></>;
  const ended = { closed: 'This room has closed: your friend has left. Start a new one from With friends.', full: 'Two friends are already playing in this room.', error: "Couldn't reach the room. Check your connection and try again." } as const;
  if (st.status in ended) return (
    <>
      <Header title="Play together" onBack={onExit} />
      <div style={{ margin: 'auto 20px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', textAlign: 'center' }}>
        <b style={{ fontSize: '18px', lineHeight: '24px' }}>{ended[st.status as keyof typeof ended]}</b>
        <button type="button" class="px-btn pink" onClick={onExit} style={{ height: '48px', padding: '0 24px', fontSize: '18px' }}>Back</button>
      </div>
    </>
  );

  const hostName = st.players.find((p) => p.seat === 0)?.name ?? 'your friend';
  const friend = st.players.find((p) => p.seat !== seat);
  const looks = (id?: string) => cloud.members.find((m) => m.user_id === id)?.look;
  const world = worldOf(puzzle.id);

  if (!st.playing) {
    const { w, h } = size, k = Math.min(70 / w, 70 / h);
    return (
      <>
        <Header title="Play together" sub={host ? (friend ? 'Ready when you are' : 'Waiting for a friend') : `Waiting for ${hostName} to start`} onBack={onExit} />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '8px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '14px', background: 'var(--cream)', boxShadow: RAISED }}>
            <div style={{ width: '76px', height: '76px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: world.colour, boxShadow: R2 }}><Board board={board} state={state} scale={k} world={world.n} players={[]} /></div>
            <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <b style={{ fontSize: '18px', lineHeight: '22px' }}>{puzzle.id} · {puzzle.name}</b>
              <span style={note}>Two of you on one board. You can't walk through each other, so plan together!</span>
            </div>
            {host && <button type="button" class="px-btn" onClick={() => setPicking(true)} style={{ height: '40px', padding: '0 12px', fontSize: '15px' }}>Change</button>}
          </div>
          <b style={{ fontSize: '17px' }}>Players ({st.players.length} of 2)</b>
          {st.players.map((p) => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', background: 'var(--cream)', boxShadow: 'var(--ring-4)' }}>
              <span style={{ position: 'relative', flex: 'none', display: 'flex' }}><Face id={p.id} size={44} /><CoopReaction react={st.react} id={p.id} /></span>
              <b style={{ flex: '1 1 auto', fontSize: '17px' }}>{p.id === cloud.me ? 'You' : p.name}{p.seat === 0 ? ' (host)' : ''}</b>
              <span style={{ padding: '2px 8px', background: '#C3E8D2', boxShadow: R2, fontSize: '13px', fontWeight: 700 }}>Ready</span>
            </div>
          ))}
          {host && <button type="button" class="px-btn" onClick={() => setInviting(true)} style={{ height: '52px', fontSize: '16px' }}>+ Invite again</button>}
          <ReactionBar onReact={(k) => { play('tap'); api.current?.react(k); }} />
        </div>
        {host && (
          <div style={{ flex: 'none', padding: '12px 20px 0' }}>
            <button type="button" class="px-btn pink" disabled={!friend} onClick={() => api.current?.start()} style={{ width: '100%', height: '52px', fontSize: '20px' }}>{friend ? 'Play together' : 'Waiting for a friend…'}</button>
          </div>
        )}
        {picking && <LevelPicker onClose={() => setPicking(false)} onPick={(p) => { setPicking(false); api.current?.setLevel(p.id); }} />}
        {inviting && <InvitePicker title="Invite again" text={coopText(room, puzzle)} onClose={() => setInviting(false)} onSent={(who) => say(who ? `Invite sent to ${who}!` : "Couldn't send the invite.")} />}
      </>
    );
  }

  const idx = ALL_LEVELS.indexOf(puzzle), next = ALL_LEVELS[idx + 1];
  const stat = (k: string, v: string) => (
    <div style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 0', background: 'var(--cream)', boxShadow: R2 }}>
      <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{k}</span>
      <b style={{ fontSize: '20px', lineHeight: '24px' }}>{v}</b>
    </div>
  );
  return (
    <>
      <Header title={`Together · ${puzzle.name}`} sub={`With ${friend?.name ?? 'your friend'}${friend?.left ? ' (left)' : ''}`} onBack={onExit} backLabel="Leave" />
      <div style={{ flex: 'none', display: 'flex', gap: '8px', margin: '4px 20px 0' }}>
        {stat('MOVES', String(duo.moves))}{stat('3 STARS AT', String(puzzle.par))}{stat('WRAPPED', `${wrappedNow} / ${duo.boxes.length}`)}
      </div>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: '10px', margin: '8px 20px 0' }}>
        <span style={{ display: 'flex', gap: '6px' }}>{st.players.map((p) => <span key={p.id} style={{ position: 'relative', display: 'flex' }}><Face id={p.id} size={30} /><CoopReaction react={st.react} id={p.id} /></span>)}</span>
        <span style={{ flex: '1 1 auto' }}><ReactionBar compact onReact={(k) => { play('tap'); api.current?.react(k); }} /></span>
      </div>
      <div ref={area} role="application" aria-label={`The puzzle, together: tap where to walk; tap a ${words().thing} next to you or swipe to push it`}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, swiped: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }}
        style={{ flex: '1 1 auto', minHeight: 0, margin: '12px 19px', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none' }}>
        <Board board={board} state={{ ...state, boxes: duo.boxes }} scale={scale} world={world.n} rootRef={boardEl}
          players={st.players.map((p) => ({ at: duo.pos[p.seat], facing: duo.facing[p.seat], look: looks(p.id) }))} />
      </div>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', margin: '0 20px' }}>
        <div style={{ width: '76px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
          <PadBtn label="Undo the last move" onAct={() => !solved && api.current?.undo()}><PixelIcon grid={G.undo} colours={ink} px={3} /></PadBtn>
          <span style={{ fontSize: '13px', fontWeight: 700 }}>Undo</span>
        </div>
        <p style={{ ...note, flex: '1 1 auto', margin: 0, alignSelf: 'center', textAlign: 'center' }}>You're the {seat === 0 ? 'host' : 'guest'}: tap to walk, tap a {world.thing} next to you or swipe to push</p>
        <div style={{ width: '76px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
          <PadBtn label="Restart" onAct={() => !solved && api.current?.restart()}><PixelIcon grid={G.restart} colours={ink} px={3} /></PadBtn>
          <span style={{ fontSize: '13px', fontWeight: 700 }}>Restart</span>
        </div>
      </div>
      {solved && (
        <>
          <div class="lk-dim" style={{ top: 'calc(-1 * var(--top-shift, 0px))' }} />
          <div class="lk-pop-in" role="dialog" aria-label="Wrapped together" style={{ position: 'absolute', left: '20px', right: '20px', top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', padding: '22px 20px', background: 'var(--cream)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink)' }}>
            <h2 style={{ margin: 0, fontSize: '28px', lineHeight: '32px' }}>Wrapped together!</h2>
            <Stars n={starsFor(duo.moves, puzzle.par)} px={7} gap={10} />
            <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>{duo.moves} moves · 3 stars at {puzzle.par}</span>
            {host ? (
              <>
                {next && isOpen(next) && <button type="button" class="px-btn pink" onClick={() => api.current?.start(next.id)} style={{ width: '100%', height: '52px', fontSize: '20px' }}>Next level together</button>}
                <button type="button" class="px-btn" onClick={() => api.current?.setLevel(puzzle.id)} style={{ width: '100%', height: '44px', fontSize: '17px' }}>Pick another level</button>
              </>
            ) : <span style={{ ...note, textAlign: 'center' }}>{hostName} picks what you play next.</span>}
            <button type="button" class="px-btn" onClick={onExit} style={{ width: '100%', height: '44px', fontSize: '17px' }}>Leave</button>
          </div>
        </>
      )}
    </>
  );
}

function CoopReaction({ react, id }: { react: Coop['react']; id: string }) {
  return <ReactionBubble r={useReaction(react, id)} left={22} top={-16} />;
}
