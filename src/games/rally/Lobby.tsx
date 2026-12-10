// A live race room: the lobby (the track, who's here with their kart, Ready, quick reactions, the host's Start), then the
// race itself, then back to the lobby for another. Late joiners wait for the next race; if the host leaves the lobby the
// room closes, and if they leave mid-race everyone still finishes. The protocol lives in live.ts.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Look } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { sendMessage, useCloud } from '../../state/cloud';
import { Loader } from '../../ui/icons';
import { Header } from '../../ui/wrap/Wrap';
import { BOTS, BUTTER, CREAM, HOT, INK, KART_IDS, KARTS, type KartId, MINT, PINK, PINKL, pickBots, TRACK_IDS, TRACKS, type TrackId } from './data';
import { type GridSpot, inviteText, joinRoom, MAX_RACERS, type Room, type RoomApi } from './live';
import { type Entrant, Race } from './Race';
import { Face, G, Icon, KartPic, LABEL, NOTE, RAISED, REACTS, SKY_X, useTrackThumb, WALLPAPER } from './ui';

const PREVIEW = { W: 179, H: 75, HY: 30, kartY: 110, kartHw: 107 };

export function LiveScreen({ room, host, kart, track, look, onExit, say }: { room: string; host: boolean; kart: KartId; track: TrackId; look?: Look; onExit: () => void; say: (m: string) => void }) {
  const cloud = useCloud();
  const [st, setSt] = useState<Room | null>(null);
  const api = useRef<RoomApi | null>(null);
  useEffect(() => {
    const a = joinRoom(room, host, kart, track, setSt);
    api.current = a;
    if (host) void sendMessage(inviteText(TRACKS[track].title, room), 'group').then((ok) => say(ok ? 'Invite sent to the group chat!' : "Couldn't post the invite, but friends can still join from Games."));
    return () => a.leave();
  }, [room]);
  const me = cloud.me ?? 'me';
  const looks = useMemo(() => new Map(cloud.members.map((m) => [m.user_id, m.look])), [cloud.members]);
  const lookOf = (id: string) => (id === me ? look : looks.get(id));

  // someone joined / left the lobby: a friendly word
  const seen = useRef<string[]>([]);
  useEffect(() => {
    if (!st || st.phase !== 'lobby') return;
    const ids = st.players.map((p) => p.id);
    const fresh = st.players.filter((p) => p.id !== me && !seen.current.includes(p.id));
    if (seen.current.length && fresh.length) { play('message'); say(`${fresh[0].name} joined!`); }
    seen.current = ids;
  }, [st?.players.map((p) => p.id).join()]);

  const title = 'Race lobby';
  if (!st || st.status === 'joining') return <Wall><Header title={title} sub="Joining…" onBack={onExit} /><Loader label="Joining the race…" /></Wall>;
  if (st.status === 'closed' || st.status === 'full' || st.status === 'error') {
    const msg = st.status === 'full' ? 'This race is full (4 racers). Start your own from the menu!'
      : st.status === 'error' ? "Couldn't reach the race. Check your connection and try again."
        : st.round > 0 ? 'The host left the race. Thanks for playing!' : "This race isn't open any more. Start your own from the menu!";
    return (
      <Wall>
        <Header title={title} onBack={onExit} />
        <div style={{ margin: 'auto 24px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', textAlign: 'center' }}>
          <b style={{ fontSize: '18px', lineHeight: '24px' }}>{msg}</b>
          <button type="button" class="px-btn pink" onClick={onExit} style={{ height: '48px', padding: '0 24px', fontSize: '18px' }}>Back to the menu</button>
        </div>
      </Wall>
    );
  }
  const a = api.current!;
  const inGrid = st.grid.some((g) => g.id === me);
  if (st.phase === 'racing' && inGrid && st.status === 'ready') {
    const entrants: Entrant[] = st.grid.map((g) => {
      if (g.bot !== undefined) { const b = BOTS[g.bot] ?? BOTS[0]; return { id: g.id, name: g.name, kart: g.kart, look: b.look, bot: { ...b, kart: g.kart }, local: host }; }
      return { id: g.id, name: g.id === me ? 'You' : g.name, kart: g.kart, look: lookOf(g.id) ?? BOTS[0].look, bot: null, local: g.id === me };
    });
    return <Race key={st.round} setup={{ track: st.track, seed: st.seed, entrants, meId: me, startAt: st.startAt }} live={{ api: a, room: st, host }}
      onExit={onExit} onAgain={() => a.toLobby()} />;
  }
  if (st.status === 'waiting' || st.phase === 'racing') {
    return (
      <Wall>
        <Header title={title} sub={TRACKS[st.track].title} onBack={onExit} />
        <div style={{ margin: 'auto 24px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', textAlign: 'center' }}>
          <b style={{ fontSize: '20px', lineHeight: '26px' }}>A race is on right now!</b>
          <span style={NOTE}>You'll line up for the next one when they're back in the lobby.</span>
          <div style={{ display: 'flex', gap: '10px' }}>{st.players.map((p) => <Face key={p.id} look={lookOf(p.id)} size={44} />)}</div>
          <button type="button" class="px-btn" onClick={onExit} style={{ height: '48px', padding: '0 24px', fontSize: '17px' }}>Back to the menu</button>
        </div>
      </Wall>
    );
  }
  return <LobbyView st={st} api={a} host={host} me={me} lookOf={lookOf} onExit={onExit} say={say} />;
}

const Wall = ({ children }: { children: preact.ComponentChildren }) => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', paddingTop: '44px', paddingBottom: '22px', boxSizing: 'border-box', ...WALLPAPER }}>{children}</div>
);

export function LobbyView({ st, api, host, me, lookOf, onExit, say }: { st: Room; api: RoomApi; host: boolean; me: string; lookOf: (id: string) => Look | undefined; onExit: () => void; say: (m: string) => void }) {
  const thumb = useTrackThumb(st.track, PREVIEW, 2600, SKY_X[st.track]);
  const players = st.players.slice(0, MAX_RACERS);
  const mine = players.find((p) => p.id === me);
  const ready = players.filter((p) => p.ready).length;
  const bots = st.fill ? pickBots(MAX_RACERS - players.length, players.map((p) => p.kart), 7) : [];
  const canStart = host && players.length >= 2 && ready === players.length;
  const [react, setReact] = useState<{ id: string; k: number; at: number } | null>(null);
  useEffect(() => { if (st.react && Date.now() - st.react.at < 3000) { setReact(st.react); const t = setTimeout(() => setReact(null), 1600); return () => clearTimeout(t); } }, [st.react?.at]);

  const start = () => {
    const seed = Math.floor(Math.random() * 1e9);
    const grid: GridSpot[] = players.map((p) => ({ id: p.id, name: p.name, kart: p.kart }));
    const fill = st.fill ? pickBots(MAX_RACERS - grid.length, grid.map((g) => g.kart), seed) : [];
    fill.forEach((b, i) => grid.push({ id: `bot-${i}`, name: b.name, kart: b.kart, bot: BOTS.findIndex((x) => x.name === b.name) }));
    play('unlock');
    api.start(grid, seed);
  };
  const cycleTrack = (d: number) => { play('tap'); api.setTrack(TRACK_IDS[(TRACK_IDS.indexOf(st.track) + d + TRACK_IDS.length) % TRACK_IDS.length]); };
  const cycleKart = () => { if (!mine) return; play('tap'); api.setKart(KART_IDS[(KART_IDS.indexOf(mine.kart) + 1) % KART_IDS.length]); };

  return (
    <Wall>
      <Header title="Race lobby" sub={host ? 'You are the host' : `Hosted by ${players.find((p) => p.host)?.name ?? '…'}`} onBack={onExit} backLabel="Leave the race"
        right={<span style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 10px 6px', background: HOT, color: CREAM, boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)', fontWeight: 700, fontSize: '17px' }}><span style={{ width: '8px', height: '8px', background: CREAM }} />LIVE</span>} />
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '4px 16px 12px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <section aria-label="Track" style={{ flex: 'none', position: 'relative', height: '150px', background: '#E9F5E4', boxShadow: RAISED, overflow: 'hidden' }}>
          {thumb && <img src={thumb} alt="" width={358} height={150} style={{ display: 'block', imageRendering: 'pixelated' }} />}
          <div style={{ position: 'absolute', left: '12px', right: '12px', bottom: '12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            {host && <button type="button" class="px-icon-btn" aria-label="Previous track" onClick={() => cycleTrack(-1)} style={{ width: '28px', height: '28px', boxShadow: 'var(--ring-2), 0 3px 0 0 var(--ink)' }}><Icon g={G.left} px={2} /></button>}
            <b role="status" style={{ flex: '1 1 auto', height: '28px', lineHeight: '26px', padding: '0 10px', background: CREAM, boxShadow: 'var(--ring-2)', fontSize: '17px', whiteSpace: 'nowrap', overflow: 'hidden' }}>{TRACKS[st.track].title}</b>
            {host && <button type="button" class="px-icon-btn" aria-label="Next track" onClick={() => cycleTrack(1)} style={{ width: '28px', height: '28px', boxShadow: 'var(--ring-2), 0 3px 0 0 var(--ink)' }}><Icon g={G.right} px={2} /></button>}
            <span style={{ height: '28px', lineHeight: '26px', padding: '0 8px', background: PINKL, boxShadow: 'var(--ring-2)', fontSize: '16px', fontWeight: 600 }}>3 laps</span>
          </div>
        </section>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={LABEL}>Racers</span><span style={{ ...LABEL, fontWeight: 600 }}>{ready} of {players.length} ready</span></div>
        {players.map((p) => (
          <div key={p.id} style={{ flex: 'none', position: 'relative', height: '62px', display: 'flex', alignItems: 'center', gap: '12px', padding: '0 12px', background: p.id === me ? PINKL : CREAM, boxShadow: RAISED }}>
            <span style={{ position: 'relative' }}>
              <Face look={lookOf(p.id)} size={44} bg={p.id === me ? PINK : '#FCEFF3'} />
              {p.host && <span style={{ position: 'absolute', right: '-10px', top: '-10px' }}><Icon g={G.crown} px={2} c={{ X: INK, Y: '#FFD86A' }} /></span>}
            </span>
            <span style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <b style={{ fontSize: '17px', lineHeight: '20px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</b>
              <span style={{ ...NOTE, fontSize: '15px' }}>{KARTS[p.kart].short}</span>
            </span>
            {p.id === me
              ? <button type="button" aria-label={`Your kart: ${KARTS[p.kart].title}. Change kart`} onClick={cycleKart} style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer' }}><KartPic kart={p.kart} look={lookOf(p.id)} scale={1} /></button>
              : <KartPic kart={p.kart} look={lookOf(p.id)} scale={1} />}
            <span style={{ flex: 'none', width: '78px', textAlign: 'center', padding: '1px 0 3px', background: p.ready ? MINT : BUTTER, boxShadow: 'var(--ring-2)', fontWeight: 700, fontSize: '15px' }}>{p.ready ? 'Ready' : 'Not yet'}</span>
            {react && react.id === p.id && <span class="lk-pop-in" style={{ position: 'absolute', left: '46px', top: '-12px' }}><Icon g={REACTS[react.k][0]} px={3} c={REACTS[react.k][1]} /></span>}
          </div>
        ))}
        {bots.map((b) => (
          <div key={b.name} style={{ flex: 'none', height: '52px', display: 'flex', alignItems: 'center', gap: '12px', padding: '0 12px', background: '#F6EBF0', boxShadow: 'var(--ring-2)' }}>
            <Face look={b.look} size={36} />
            <span style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: '16px', lineHeight: '19px' }}>{b.name}</b><span style={{ ...NOTE }}>Computer · {KARTS[b.kart].short}</span></span>
          </div>
        ))}
        <span style={{ ...NOTE, textAlign: 'center', fontSize: '15px' }}>
          {st.fill ? 'Empty spots get a computer racer' : 'Only friends race (no computer racers)'}
          {host && <> · <button type="button" onClick={() => api.setFill(!st.fill)} style={{ padding: 0, border: 0, background: 'none', fontFamily: 'inherit', fontWeight: 700, fontSize: '15px', color: '#C94E7C', textDecoration: 'underline', cursor: 'pointer' }}>{st.fill ? 'turn off' : 'turn on'}</button></>}
        </span>
        <div role="group" aria-label="Quick reactions" style={{ display: 'flex', justifyContent: 'center', gap: '18px' }}>
          {REACTS.map(([g, c, label], k) => (
            <button key={label} type="button" class="px-icon-btn" aria-label={`Send ${label}`} onClick={() => { play('tap'); api.react(k); }} style={{ width: '54px', height: '40px', boxShadow: 'var(--ring-2), 0 4px 0 0 var(--ink)' }}><Icon g={g} px={3} c={c} /></button>
          ))}
        </div>
        {host && <button type="button" onClick={() => void sendMessage(inviteText(TRACKS[st.track].title, st.room), 'group').then((ok) => say(ok ? 'Invite sent again!' : "Couldn't send the invite."))}
          style={{ alignSelf: 'center', padding: '4px', border: 0, background: 'none', fontFamily: 'inherit', fontWeight: 700, fontSize: '15px', color: '#C94E7C', textDecoration: 'underline', cursor: 'pointer' }}>Invite the group again</button>}
      </div>
      <div style={{ flex: 'none', padding: '10px 16px 12px' }}>
        {host
          ? <button type="button" class="px-btn pink" disabled={!canStart} onClick={start} style={{ width: '100%', height: '60px', fontSize: canStart ? '26px' : '18px' }}>
            {canStart ? 'Start race' : players.length < 2 ? 'Waiting for a friend…' : 'Waiting for everyone to be ready…'}
          </button>
          : <button type="button" class={`px-btn${mine?.ready ? '' : ' pink'}`} onClick={() => { play('tap'); api.setReady(!mine?.ready); }} style={{ width: '100%', height: '60px', fontSize: '22px' }}>
            {mine?.ready ? `Ready! Waiting for ${players.find((p) => p.host)?.name ?? 'the host'}` : "I'm ready!"}
          </button>}
      </div>
    </Wall>
  );
}
