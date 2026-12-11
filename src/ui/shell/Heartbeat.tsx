// Heartbeat (V2-M4, decisions 62–63): the circle's polaroid board on the home tab, posting a new polaroid,
// and one polaroid opened large with its reactions. The board lives inside Home's scrolling section; the
// sheets are drawn by Home above everything else (so they don't scroll with the board).
import { play } from '../../lib/sound';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import type { Look } from '../../avatar/catalog';
import { type Cloud, photoUrl, type Reaction, useCloud } from '../../state/cloud';
import { ago, CAPTION_MAX, createPost, deletePost, loadPosts, type Post, togglePostReaction, watchPosts } from '../../state/posts';
import { useProfile } from '../../state/profile';
import { Digits } from '../Digits';
import { ICONS, Loader, PixelIcon } from '../icons';

const INK = 'var(--ink)';
// Each polaroid leans its own way (by id, so it keeps its tilt when the board reloads).
const TILT = [-2.5, 2, -1.2, 2.6, -1.8, 1.4, -2.2, 0.8];
const tilt = (id: number) => TILT[id % TILT.length];

// The same four reactions as the chat (Friends.tsx).
const REACT: Record<Reaction, { name: string; g: string[]; c: string[] }> = {
  heart: { name: 'heart', g: ['.11.11.', '1111111', '1211111', '.11111.', '..111..', '...1...', '.......'], c: ['var(--pink-dark)', '#FFFFFF', 'var(--pink-dark)'] },
  star: { name: 'star', g: ['...1...', '..111..', '1111111', '.11211.', '.11111.', '.11.11.', '.1...1.'], c: ['#F2C46B', '#FFFFFF', '#F2C46B'] },
  laugh: { name: 'laughing face', g: ['.11111.', '1111111', '1212121', '1111111', '1233321', '1123211', '.11111.'], c: ['#FFD86A', INK, 'var(--pink-dark)'] },
  flower: { name: 'flower', g: ['..1.1..', '.11111.', '1112111', '.11111.', '..131..', '...3...', '..33...'], c: ['var(--pink-mid)', '#FFD86A', '#8ED07A'] },
};
const KINDS = Object.keys(REACT) as Reaction[];
const ReactIcon = ({ k, size }: { k: Reaction; size: number }) => {
  const r = REACT[k], d = ['', '', ''];
  r.g.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '.') d[+v - 1] += `M${x} ${y}h1v1h-1z`; }));
  return <svg width={size} height={size} viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true" style={{ flex: 'none' }}>{d.map((p, i) => <path key={i} fill={r.c[i]} d={p} />)}</svg>;
};

const Cross = () => (
  <svg width="16" height="16" viewBox="0 0 4 4" aria-hidden="true" shape-rendering="crispEdges"><path fill={INK} d="M0 0h1v1H0zM3 0h1v1H3zM1 1h2v2H1zM0 3h1v1H0zM3 3h1v1H3z" /></svg>
);
const Gallery = () => (
  <svg width="18" height="14" viewBox="0 0 9 7" shape-rendering="crispEdges" aria-hidden="true"><path fill={INK} d="M0 0h9v1H0zM0 6h9v1H0zM0 1h1v5H0zM8 1h1v5H8zM1 4h1v1H1zM1 5h3v1H1zM2 3h1v1H2zM3 4h1v1H3zM4 3h2v1H4zM3 2h1v1H3z" /><path fill="var(--pink-dark)" d="M5 1h2v2H5z" /></svg>
);

/** Closes an overlay with Escape (keyboards and desktop browsers). */
function useEscape(onClose: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
}

/** Who posted or reacted: their name and look (mine from this phone, so a fresh edit shows at once). */
function usePeople() {
  const cloud = useCloud(), profile = useProfile();
  return (id: string): { name: string; look?: Look; me: boolean } => {
    const m = cloud.members.find((x) => x.user_id === id), me = id === cloud.me;
    return { name: me ? 'You' : m?.name ?? 'A friend', look: me ? profile?.look ?? m?.look : m?.look, me };
  };
}

const Face = ({ look, size }: { look?: Look; size: number }) => (
  <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: 'var(--ring-2)' }}>
    {look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}
  </span>
);

/** A polaroid's photo, fetched with a short-lived private link; a soft blank square until it arrives. */
function PostPhoto({ path, size }: { path: string; size: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let on = true; void photoUrl(path).then((u) => on && setUrl(u)); return () => { on = false; }; }, [path]);
  const box = { width: `${size}px`, height: `${size}px`, display: 'block', boxShadow: '0 0 0 2px #EFE4EC' };
  return url ? <img src={url} alt="" draggable={false} style={{ ...box, objectFit: 'cover' }} /> : <span style={{ ...box, background: 'var(--shade)' }} />;
}

// ---------- the board's data ----------
export type Board = { posts: Post[]; loaded: boolean; error?: string; reload: () => void; react: (p: Post, k: Reaction) => Promise<string | null> };

/** The circle's polaroids, kept live while the Heartbeat tab is showing. `fresh` (pull to refresh) loads them again. */
export function useBoard(active: boolean, fresh: number): Board {
  const cloud = useCloud();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [, tick] = useState(0);
  const load = useRef(() => {});
  useEffect(() => {
    if (!active || !cloud.circle) return;
    let on = true, timer = 0;
    load.current = () => void loadPosts().then((r) => { if (!on) return; setPosts(r.posts); setError(r.error); setLoaded(true); });
    load.current();
    // A burst of changes (a post and its first reactions) loads once.
    const stop = watchPosts(() => { clearTimeout(timer); timer = window.setTimeout(() => load.current(), 250); });
    const every = setInterval(() => tick((n) => n + 1), 60_000); // "now" becomes "1m"
    return () => { on = false; clearTimeout(timer); clearInterval(every); stop(); };
  }, [active, cloud.circle, fresh]);
  // A reaction shows the moment you tap; it's saved in the background and put back if saving fails.
  const react = async (p: Post, k: Reaction) => {
    const me = cloud.me;
    if (!me) return 'Can’t reach your circle right now.';
    const mine = p.reactions.some((r) => r.user_id === me && r.kind === k);
    const flip = (list: Post[]) => list.map((x) => (x.id !== p.id ? x : {
      ...x, reactions: mine ? x.reactions.filter((r) => !(r.user_id === me && r.kind === k)) : [...x.reactions, { user_id: me, kind: k }],
    }));
    setPosts(flip);
    play('tap');
    const err = await togglePostReaction(p, k, mine);
    if (err) load.current();
    return err;
  };
  return { posts, loaded, error, reload: () => load.current(), react };
}

// ---------- the board ----------
const card = { boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '22px 20px', background: 'var(--cream)', boxShadow: 'var(--ring-4), var(--block-8)', textAlign: 'center' } as const;
const note = { fontSize: '14px', lineHeight: '18px', fontWeight: 500, color: 'var(--ink-2)' } as const;
const waiting = (c: Cloud) => (c.status === 'connecting' ? '' : 'Can’t reach your circle right now. Your polaroids will show up once it connects.');

/** The polaroid board, newest first, two to a row. Sits in the flow of Home's scrolling Heartbeat section. */
export function PolaroidBoard({ board, onOpen, onNew }: { board: Board; onOpen: (id: number) => void; onNew: () => void }) {
  const cloud = useCloud(), who = usePeople();
  const wrap = { margin: '0 20px', width: '350px' };

  if (!cloud.circle) {
    return cloud.status === 'connecting'
      ? <div style={{ ...wrap, display: 'flex', padding: '40px 0' }}><Loader label="Finding your circle…" /></div>
      : <div style={{ ...wrap, ...card }}><b style={{ fontSize: '18px', lineHeight: '22px' }}>Polaroids need your circle</b><span style={note}>{waiting(cloud)}</span></div>;
  }
  if (!board.loaded) return <div style={{ ...wrap, display: 'flex', padding: '40px 0' }}><Loader label="Loading polaroids…" /></div>;
  if (board.error && !board.posts.length) {
    return (
      <div style={{ ...wrap, ...card }}>
        <b style={{ fontSize: '18px', lineHeight: '22px' }}>Couldn’t load the board</b>
        <span style={note}>{board.error}</span>
        <button type="button" class="px-btn" onClick={board.reload} style={{ height: '40px', padding: '0 16px', fontSize: '16px' }}>Try again</button>
      </div>
    );
  }
  if (!board.posts.length) {
    return (
      <div class="lk-in" style={{ ...wrap, ...card }}>
        <div style={{ transform: 'rotate(-3deg)', padding: '8px 8px 22px', background: '#FFFFFF', boxShadow: 'var(--ring-2)' }}>
          <div style={{ width: '96px', height: '96px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--shade)' }}><PixelIcon {...ICONS.camera} px={4} /></div>
        </div>
        <b style={{ fontSize: '18px', lineHeight: '22px' }}>Share your first polaroid with the circle</b>
        <span style={note}>A photo and a few words: a little moment, just for your friends.</span>
        <button type="button" class="px-btn pink" onClick={onNew} style={{ marginTop: '6px', height: '44px', padding: '0 18px', fontSize: '16px' }}><PixelIcon {...ICONS.camera} px={2} /><span>New polaroid</span></button>
      </div>
    );
  }

  return (
    <div class="lk-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignItems: 'start', gap: '22px 14px', padding: '4px 22px 0' }}>
      {board.posts.map((p, i) => {
        const w = who(p.user_id), n = p.reactions.length;
        // Scattered: the right-hand column sits a little lower, and every polaroid leans its own way.
        return (
          <button key={p.id} type="button" onClick={() => onOpen(p.id)} aria-label={`${w.me ? 'Your' : `${w.name}’s`} polaroid${p.caption ? `: ${p.caption}` : ''}, ${ago(p.created_at)}. Open`}
            style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px 8px 10px', border: 0, borderRadius: 0, background: '#FFFFFF', boxShadow: 'var(--ring-2), 0 6px 0 0 rgba(90,58,87,.35)', transform: `translateY(${i % 2 ? 16 : 0}px) rotate(${tilt(p.id)}deg)`, fontFamily: 'inherit', color: INK, textAlign: 'left', cursor: 'pointer' }}>
            <PostPhoto path={p.photo} size={150} />
            <span style={{ minHeight: '30px', fontSize: '12px', lineHeight: '15px', fontWeight: 600, wordBreak: 'break-word', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.caption}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Face look={w.look} size={20} />
              <span style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '11px', lineHeight: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{w.name} · {ago(p.created_at)}</span>
            </span>
            {n > 0 && (
              <span aria-label={`${n} reaction${n > 1 ? 's' : ''}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {KINDS.filter((k) => p.reactions.some((r) => r.kind === k)).map((k) => {
                  const by = p.reactions.filter((r) => r.kind === k);
                  return (
                    <span key={k} style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '2px 4px', background: by.some((r) => r.user_id === cloud.me) ? 'var(--pink-light)' : 'var(--cream)', boxShadow: 'var(--ring-2)' }}>
                      <ReactIcon k={k} size={12} /><Digits value={by.length} z={1} />
                    </span>
                  );
                })}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** The camera button that opens a new polaroid, floating over the board above the tab bar. */
export function NewPolaroidButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="New polaroid" onClick={onClick} class="lk-pop-in"
      style={{ position: 'absolute', right: '22px', bottom: '104px', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, borderRadius: 0, background: 'var(--pink)', boxShadow: 'var(--ring-4), 0 8px 0 0 var(--ink), inset 0 4px 0 0 var(--pink-light), inset 0 -4px 0 0 var(--pink-dark)', cursor: 'pointer' }}>
      <PixelIcon {...ICONS.camera} px={4} />
    </button>
  );
}

// Overlays sit in a column of their own, so the sheet and dim follow the same 390-wide column as the screen.
const layer = { top: 0, height: 'var(--stage-h, 844px)' };

// ---------- posting a polaroid ----------
/** The New polaroid sheet: take or choose a photo, add a caption, share it with the circle. */
export function NewPolaroid({ onClose, onPosted }: { onClose: () => void; onPosted: () => void }) {
  const cloud = useCloud();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const camera = useRef<HTMLInputElement>(null), gallery = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const close = () => { if (!busy) onClose(); };
  useEscape(close);

  const pick = (e: Event) => {
    const input = e.target as HTMLInputElement, f = input.files?.[0];
    input.value = ''; // picking the same photo again still counts
    if (!f) return;
    if (!f.type.startsWith('image/')) { setError('That isn’t a photo. Try another one.'); return; }
    setError(''); setFile(f); setPreview(URL.createObjectURL(f));
  };
  const share = async () => {
    if (!file || busy) return;
    setBusy(true); setError('');
    const err = await createPost(file, caption);
    setBusy(false);
    if (err) setError(err);
    else onPosted();
  };
  const small = { height: '44px', padding: '0 10px', fontSize: '15px', justifyContent: 'center' };

  return (
    <div class="col" style={layer}>
      <div class="lk-dim" onClick={close} />
      <div class="lk-sheet" role="dialog" aria-modal="true" aria-labelledby="new-polaroid-title" style={{ alignItems: 'center', gap: '14px', padding: '16px 24px 30px' }}>
        <div style={{ alignSelf: 'stretch', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h2 id="new-polaroid-title" style={{ margin: 0, flex: '1 1 auto', fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>New polaroid</h2>
          <button type="button" class="px-icon-btn" aria-label="Close" disabled={busy} onClick={close} style={{ width: '40px', height: '40px' }}><Cross /></button>
        </div>
        {/* The polaroid as it will look on the board; you write the caption right on it */}
        <div style={{ width: '200px', display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 10px 8px', background: '#FFFFFF', boxShadow: 'var(--ring-2), 0 6px 0 0 rgba(90,58,87,.35)', transform: 'rotate(-2deg)', boxSizing: 'border-box' }}>
          {preview
            ? <img src={preview} alt="Your photo" style={{ width: '180px', height: '180px', display: 'block', objectFit: 'cover' }} />
            : <span style={{ width: '180px', height: '180px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', background: 'var(--shade)' }}><PixelIcon {...ICONS.camera} px={4} /><b style={{ fontSize: '13px', lineHeight: '16px', color: 'var(--ink-2)', textAlign: 'center' }}>Take or choose a photo below</b></span>}
          {/* 16 px text: smaller makes iPhones zoom the page in when you start typing */}
          <textarea aria-label="Caption" rows={2} maxLength={CAPTION_MAX} placeholder="Write a caption…" value={caption} disabled={busy} enterkeyhint="done"
            onInput={(e) => setCaption((e.target as HTMLTextAreaElement).value.replace(/\n/g, ' ').slice(0, CAPTION_MAX))}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
            style={{ width: '100%', height: '42px', margin: 0, padding: '2px 0', border: 0, borderBottom: '2px dashed var(--shade-3)', borderRadius: 0, outline: 'none', resize: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: '16px', lineHeight: '19px', fontWeight: 600, color: INK, boxSizing: 'border-box' }} />
          <span style={{ alignSelf: 'flex-end', display: 'flex' }} aria-label={`${caption.length} of ${CAPTION_MAX} characters`}><Digits value={`${caption.length}/${CAPTION_MAX}`} z={2} /></span>
        </div>
        <div style={{ alignSelf: 'stretch', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '14px' }}>
          <button type="button" class="px-btn" disabled={busy} onClick={() => camera.current?.click()} style={small}><PixelIcon {...ICONS.camera} px={2} /><span>Take photo</span></button>
          <button type="button" class="px-btn" disabled={busy} onClick={() => gallery.current?.click()} style={small}><Gallery /><span>Choose photo</span></button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
        <input ref={gallery} type="file" accept="image/*" hidden onChange={pick} />
        {error && <p role="alert" style={{ margin: 0, fontSize: '14px', lineHeight: '18px', fontWeight: 700, color: 'var(--pink-dark)', textAlign: 'center' }}>{error}</p>}
        {!cloud.circle && <p role="status" style={{ margin: 0, ...note, textAlign: 'center' }}>Can’t reach your circle right now.</p>}
        <button type="button" class="px-btn pink" disabled={!file || busy || !cloud.circle} onClick={share} style={{ alignSelf: 'stretch', height: '48px', fontSize: '18px', justifyContent: 'center' }}>
          {busy ? <span>Sharing…</span> : <><PixelIcon {...ICONS.heart} px={2} /><span>Share with your circle</span></>}
        </button>
      </div>
    </div>
  );
}

// ---------- one polaroid, opened ----------
/** A polaroid large: the photo, caption, who and when, reactions to toggle, and Delete on your own. */
export function PolaroidView({ post, onClose, onChanged, onReact, toast }: { post: Post; onClose: () => void; onChanged: () => void; onReact: (k: Reaction) => Promise<string | null>; toast: (m: string) => void }) {
  const cloud = useCloud(), who = usePeople();
  const w = who(post.user_id);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  useEscape(onClose);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);

  const react = async (k: Reaction) => { const err = await onReact(k); if (err) toast(`Couldn’t save that reaction: ${err}`); };
  const remove = async () => {
    if (!sure) { setSure(true); return; }
    setBusy(true);
    const err = await deletePost(post);
    setBusy(false);
    if (err) { toast(err); setSure(false); return; }
    onClose(); onChanged(); toast('Polaroid deleted');
  };

  return (
    <div class="col" style={layer}>
      <div class="lk-dim" onClick={onClose} style={{ background: 'rgba(59, 31, 53, 0.55)' }} />
      <div style={{ position: 'absolute', left: '35px', top: 'calc(var(--top-shift, 0px) + 96px)', width: '320px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '28px' }}>
        <div class="lk-pop-in" role="dialog" aria-modal="true" aria-label={`${w.me ? 'Your' : `${w.name}’s`} polaroid`}
          style={{ width: '320px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 12px 16px', background: '#FFFFFF', boxShadow: 'var(--ring-4), 0 10px 0 0 rgba(59,31,53,.5)' }}>
          <PostPhoto path={post.photo} size={296} />
          {post.caption && <span style={{ fontSize: '17px', lineHeight: '21px', fontWeight: 600, wordBreak: 'break-word' }}>{post.caption}</span>}
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: '32px' }}>
            <Face look={w.look} size={28} />
            <span style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>{w.name} · {ago(post.created_at)}</span>
            {post.user_id === cloud.me && (
              <button type="button" class={sure ? 'px-btn pink' : 'px-btn'} disabled={busy} onClick={remove} aria-label={sure ? 'Tap again to delete this polaroid for everyone' : 'Delete this polaroid'}
                style={{ flex: 'none', height: '32px', padding: '0 10px', fontSize: '13px' }}>{busy ? 'Deleting…' : sure ? 'Delete?' : 'Delete'}</button>
            )}
          </span>
          <div role="group" aria-label="React" style={{ display: 'flex', gap: '10px', paddingBottom: '4px' }}>
            {KINDS.map((k) => {
              const by = post.reactions.filter((r) => r.kind === k), mine = by.some((r) => r.user_id === cloud.me);
              const names = by.map((r) => who(r.user_id).name).join(', ');
              return (
                <button key={k} type="button" aria-pressed={mine} disabled={!cloud.circle} onClick={() => void react(k)} title={names || undefined}
                  aria-label={`${mine ? 'Take back your' : 'React with a'} ${REACT[k].name}${by.length ? ` · ${by.length}${names ? `: ${names}` : ''}` : ''}`}
                  style={{ flex: '1 1 0', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: 0, border: 0, borderRadius: 0, background: mine ? 'var(--pink-light)' : 'var(--cream)', boxShadow: `var(--ring-2), 0 4px 0 0 ${INK}`, color: INK, cursor: 'pointer' }}>
                  <ReactIcon k={k} size={21} />
                  {by.length > 0 && <Digits value={by.length} z={2} />}
                </button>
              );
            })}
          </div>
        </div>
        <button type="button" class="px-icon-btn lk-pop-in" aria-label="Close" onClick={onClose} style={{ width: '56px', height: '56px' }}><span style={{ transform: 'scale(1.5)', display: 'flex' }}><Cross /></span></button>
      </div>
    </div>
  );
}
