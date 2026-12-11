import { useMemo, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { type Body, COLOURS, itemsFor, type Look, withBody } from '../../avatar/catalog';
import type { Options } from '../../state/options';
import { Digits } from '../Digits';
import { STAGE_H } from '../../constants';
import { Pen, TabIcon, Tick } from '../icons';

export type CreatorTab = 'me' | 'skin' | 'hair' | 'eyes' | 'outfit';
type LookTab = Exclude<CreatorTab, 'me'>;
const TABS: { id: CreatorTab; label: string }[] = [
  { id: 'me', label: 'Me' },
  { id: 'skin', label: 'Skin' },
  { id: 'hair', label: 'Hair' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'outfit', label: 'Outfit' },
];
// Thumbnail crop per tab (viewBox in art px) and size in screen px.
const THUMB: Record<Exclude<LookTab, 'skin'>, [string, number, number]> = {
  hair: ['1 0 32 31', 56, 54],
  eyes: ['8 13 18 10', 54, 30],
  outfit: ['4 24 26 24', 52, 48],
};

const INK = 'var(--ink)';
const ring = (c: string, w: number) => `0 -${w}px 0 0 ${c}, 0 ${w}px 0 0 ${c}, -${w}px 0 0 0 ${c}, ${w}px 0 0 0 ${c}`;

type Props = {
  name: string;
  look: Look;
  tab: CreatorTab;
  onTab: (t: CreatorTab) => void;
  onLook: (l: Look) => void;
  onConfirm: () => void;
  /** Editing your look from the garden: header and buttons change, and Cancel puts the old look back. */
  editing?: boolean;
  onCancel?: () => void;
  /** The Me tab (editing only, decision 54): name, options and a stats line. */
  me?: { draftName: string; onName: (n: string) => void; options: Options; onOptions: (o: Options) => void; harvests: number; plots: number; days: number | null; note?: string; onTransferCode?: () => Promise<string | null> };
};
const OPTION_LABELS: [keyof Options, string][] = [['music', 'Music'], ['sounds', 'Sound effects'], ['alerts', 'Tell me when plants are ready']];

/** One screen with top tabs to switch freely (decision 32); the avatar alone is shown close-up at 6 px per art px (decision 31). */
export function Creator({ name, look, tab: shownTab, onTab, onLook, onConfirm, editing = false, onCancel, me }: Props) {
  const isMe = shownTab === 'me' && editing && !!me;
  // The avatar gets what's left between the title and the panel (shorter on Safari with its toolbars).
  const avH = Math.max(110, Math.min(250, STAGE_H - 118 - 120 - 332 - 26)), avW = Math.round((avH * 34) / 50);
  const tab: LookTab = shownTab === 'me' ? 'hair' : shownTab; // the look controls are hidden on the Me tab
  const hasStyles = tab !== 'skin';
  const part = look[tab];
  const set = (patch: Partial<Look[LookTab]>) => onLook({ ...look, [tab]: { ...part, ...patch } } as Look);

  const items = useMemo(() => {
    if (!hasStyles) return [];
    const t = tab as Exclude<LookTab, 'skin'>;
    return itemsFor(look.body)[t].map((label, i) => ({ label, i, look: { ...look, [t]: { ...look[t], style: i } } as Look }));
  }, [tab, look]);

  const swatches = COLOURS[tab];
  const colourName = swatches[part.color].name;
  const styleName = hasStyles ? itemsFor(look.body)[tab as Exclude<LookTab, 'skin'>][(part as { style: number }).style] ?? '' : '';
  const body: Body = look.body ?? 'girl';

  return (
    <>
      <svg width="96" height="18" viewBox="0 0 16 3" aria-hidden="true" shape-rendering="crispEdges" style={{ position: 'absolute', left: '147px', top: `${110 + avH}px`, opacity: 0.22 }}>
        <path fill={INK} d="M3 0h10v1H3zM1 1h14v1H1zM3 2h10v1H3z" />
      </svg>
      <Avatar look={look} width={avW} height={avH} alive class="lk-av" label={`Your avatar: ${styleName || colourName}`} style={{ position: 'absolute', left: `${195 - avW / 2}px`, top: '118px' }} />

      <div class="lk-in px-panel" style={{ position: 'absolute', left: '20px', top: '50px', width: '350px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px 12px 12px' }}>
        <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>{editing ? `Looking good, ${name}!` : `Hi, ${name}!`}</span>
        <h1 style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700, whiteSpace: 'nowrap' }}>{editing ? 'Your profile' : 'Make your avatar'}</h1>
        {/* girl or boy (decision 92): swaps the hair and outfit sets; colours and eyes stay */}
        <div role="radiogroup" aria-label="Girl or boy" style={{ position: 'absolute', right: '12px', top: '12px', display: 'flex', gap: '6px' }}>
          {(['girl', 'boy'] as Body[]).map((b) => (
            <button key={b} type="button" role="radio" aria-checked={body === b} onClick={() => { if (body !== b) onLook(withBody(look, b)); }}
              style={{ height: '32px', padding: '0 12px', border: 0, borderRadius: 0, fontFamily: 'inherit', fontSize: '14px', fontWeight: 700, color: INK, cursor: 'pointer', background: body === b ? 'var(--lilac)' : 'var(--cream-2)', boxShadow: body === b ? ring(INK, 2) : ring('var(--shade-3)', 2) }}>
              {b === 'girl' ? 'Girl' : 'Boy'}
            </button>
          ))}
        </div>
      </div>

      <div class="lk-in" style={{ position: 'absolute', left: '12px', bottom: '120px', width: '366px', height: '332px', display: 'flex', flexDirection: 'column' }}>
        <div role="tablist" aria-label="Avatar parts" style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-end', gap: '6px', padding: '0 8px' }}>
          {TABS.filter((t) => t.id !== 'me' || isMeAvailable(editing, me)).map((t) => {
            const on = t.id === shownTab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={t.label}
                onClick={() => onTab(t.id)}
                style={{
                  flex: t.id === 'me' ? '0 0 52px' : '1 1 0', height: on ? '48px' : '40px', marginBottom: on ? '-4px' : '0', boxSizing: 'border-box',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '0 6px', border: 0, borderRadius: 0,
                  background: on ? 'var(--cream)' : 'var(--lilac)', color: INK, fontSize: '16px', lineHeight: '16px', fontWeight: on ? 700 : 500, cursor: 'pointer',
                  boxShadow: on ? `0 -4px 0 0 ${INK}, -4px 0 0 0 ${INK}, 4px 0 0 0 ${INK}` : `${ring(INK, 4)}, inset 0 4px 0 0 var(--lilac-light)`,
                }}
              >
                {t.id === 'me' ? <TabIcon id={t.id} /> : <span>{t.label}</span>}{/* portrait: words only, the Me tab is a heart */}
              </button>
            );
          })}
        </div>

        <div style={{ flex: '1 1 auto', minHeight: 0, marginTop: '4px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 16px', background: 'var(--cream)', boxShadow: `${ring(INK, 4)}, 0 8px 0 0 ${INK}` }}>
          {isMe && <MeTab {...me!} />}
          {!isMe && hasStyles && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '16px', lineHeight: '16px', fontWeight: 700 }}>Style</span>
                <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>{styleName}</span>
              </div>
              <div role="group" aria-label="Styles, scroll for more" style={{ display: 'flex', gap: '8px', padding: '4px 4px 12px', marginBottom: '-8px', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x proximity' }}>
                {items.map((it) => {
                  const on = it.i === (part as { style: number }).style;
                  const [vb, w, h] = THUMB[tab as Exclude<LookTab, 'skin'>];
                  return (
                    <button
                      key={it.label}
                      type="button"
                      aria-label={it.label}
                      aria-pressed={on}
                      onClick={() => set({ style: it.i } as never)}
                      style={{
                        position: 'relative', flex: 'none', width: '54px', height: '64px', scrollSnapAlign: 'start', boxSizing: 'border-box',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, borderRadius: 0, cursor: 'pointer',
                        background: on ? 'var(--lilac)' : 'var(--cream-2)',
                        boxShadow: on ? `${ring(INK, 4)}, 0 8px 0 0 ${INK}, inset 4px 4px 0 0 var(--lilac-light)` : ring('var(--shade-3)', 4),
                      }}
                    >
                      <Avatar look={it.look} width={w} height={h} viewBox={vb} />
                      {on && (
                        <span style={{ position: 'absolute', top: '4px', right: '4px', width: '24px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: INK }}>
                          <Tick colour="var(--cream)" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!isMe && <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '16px', lineHeight: '16px', fontWeight: 700 }}>{hasStyles ? 'Colour' : 'Skin tone'}</span>
              <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>{hasStyles ? `${styleName} · ${colourName}` : colourName}</span>
            </div>
            {!hasStyles && <p style={{ margin: 0, fontSize: '16px', lineHeight: '20px', color: 'var(--ink-2)' }}>Skin is colour only. Pick the tone that feels like you.</p>}
            <div role="radiogroup" aria-label={hasStyles ? 'Colour' : 'Skin tone'} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '4px 12px' }}>
              {swatches.map((sw, i) => {
                const on = i === part.color;
                return (
                  <div key={sw.hex} style={{ display: 'flex', justifyContent: 'center' }}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={sw.name}
                      onClick={() => set({ color: i })}
                      style={{ width: '44px', height: '44px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, borderRadius: 0, cursor: 'pointer', background: on ? 'var(--cream-2)' : 'transparent', boxShadow: on ? ring(INK, 4) : 'none' }}
                    >
                      <span style={{ width: '28px', height: '28px', background: sw.hex, boxShadow: ring(INK, 4) }} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>}
        </div>
      </div>

      <button class="lk-in px-btn pink" type="button" onClick={onConfirm} style={{ position: 'absolute', left: '206px', bottom: '40px', width: '164px', height: '48px', fontSize: '20px' }}>
        <Tick />
        <span>{editing ? 'Save' : 'Confirm'}</span>
      </button>
      {editing && (
        <button class="lk-in px-btn" type="button" onClick={onCancel} style={{ position: 'absolute', left: '20px', bottom: '40px', width: '164px', height: '48px', fontSize: '20px' }}>
          Cancel
        </button>
      )}
    </>
  );
}

const isMeAvailable = (editing: boolean, me: Props['me']) => editing && !!me;
const ring2 = ring(INK, 2);

/** Me tab: your name (shown to your circle), the three switches and a stats line (mockup "profile" state). */
function MeTab({ draftName, onName, options, onOptions, harvests, plots, days, note, onTransferCode }: NonNullable<Props['me']>) {
  const [code, setCode] = useState<string | null>(null);
  const getCode = async () => { setCode('…'); setCode((await onTransferCode?.()) ?? 'offline'); };
  return (
    <>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '16px', lineHeight: '16px', fontWeight: 700 }}>Your name <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--ink-2)' }}>· shown to your circle</span></span>
        <span style={{ height: '44px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px', background: 'var(--cream)', boxShadow: `${ring2}, inset 0 4px 0 0 var(--shade)` }}>
          <input
            type="text"
            maxLength={14}
            value={draftName}
            onInput={(e) => onName((e.target as HTMLInputElement).value.slice(0, 14))}
            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            autoComplete="off"
            spellcheck={false}
            enterKeyHint="done"
            style={{ flex: '1 1 auto', minWidth: 0, height: '36px', border: 0, outline: 'none', background: 'transparent', padding: 0, fontFamily: 'inherit', fontSize: '16px', fontWeight: 600, color: INK }}
          />
          <Pen />
        </span>
      </label>
      <div role="group" aria-label="Options" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <span style={{ fontSize: '16px', lineHeight: '16px', fontWeight: 700 }}>Options</span>
        {OPTION_LABELS.map(([k, label]) => {
          const on = options[k];
          return (
            <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', height: '24px' }}>
              <span style={{ fontSize: '16px', lineHeight: '20px', fontWeight: 500 }}>{label}</span>
              <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onOptions({ ...options, [k]: !on })} style={{ position: 'relative', width: '44px', height: '22px', padding: 0, border: 0, borderRadius: 0, background: on ? 'var(--pink-dark)' : '#E4DCE6', boxShadow: ring2, cursor: 'pointer' }}>
                <span style={{ position: 'absolute', left: on ? '24px' : '4px', top: '3px', width: '16px', height: '16px', background: 'var(--cream)', boxShadow: ring2 }} />
              </button>
            </div>
          );
        })}
      </div>
      {note ? <p role="status" style={{ marginTop: 'auto', marginBottom: 0, fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: INK }}>{note}</p> : <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>
        Harvests <Digits value={harvests} z={2} /> · Plots <Digits value={`${plots}/9`} z={2} />
        {days !== null && <> · Days in the circle <Digits value={days} z={2} /></>}
        <span style={{ flex: '1 1 auto' }} />
        {onTransferCode && (code && code !== 'offline'
          ? <span role="status" style={{ fontSize: '12px', color: INK }}>New phone code: <b style={{ fontSize: '16px', letterSpacing: '1px', userSelect: 'all' }}>{code}</b></span>
          : <button type="button" onClick={getCode} style={{ height: '24px', padding: '0 8px', border: 0, borderRadius: 0, background: 'var(--cream-2)', boxShadow: ring2, fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, color: INK, cursor: 'pointer' }}>{code === 'offline' ? 'Can’t reach the circle · try again' : 'New phone?'}</button>)}
      </div>}
    </>
  );
}
