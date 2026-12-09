import { useMemo } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { COLOURS, ITEMS, type Look } from '../../avatar/catalog';
import { TabIcon, Tick } from '../icons';

export type CreatorTab = 'skin' | 'hair' | 'eyes' | 'outfit';
const TABS: { id: CreatorTab; label: string }[] = [
  { id: 'skin', label: 'Skin' },
  { id: 'hair', label: 'Hair' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'outfit', label: 'Outfit' },
];
// Thumbnail crop per tab (viewBox in art px) and size in screen px.
const THUMB: Record<Exclude<CreatorTab, 'skin'>, [string, number, number]> = {
  hair: ['1 0 32 31', 56, 54],
  eyes: ['8 13 18 10', 54, 30],
  outfit: ['4 24 26 24', 52, 48],
};

const INK = '#5A3A57';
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
};

/** One screen with top tabs to switch freely (decision 32); the avatar alone is shown close-up at 6 px per art px (decision 31). */
export function Creator({ name, look, tab, onTab, onLook, onConfirm, editing = false, onCancel }: Props) {
  const hasStyles = tab !== 'skin';
  const part = look[tab];
  const set = (patch: Partial<Look[CreatorTab]>) => onLook({ ...look, [tab]: { ...part, ...patch } } as Look);

  const items = useMemo(() => {
    if (!hasStyles) return [];
    const t = tab as Exclude<CreatorTab, 'skin'>;
    return ITEMS[t].map((label, i) => ({ label, i, look: { ...look, [t]: { ...look[t], style: i } } as Look }));
  }, [tab, look]);

  const swatches = COLOURS[tab];
  const colourName = swatches[part.color].name;
  const styleName = hasStyles ? ITEMS[tab as Exclude<CreatorTab, 'skin'>][(part as { style: number }).style] : '';

  return (
    <>
      <svg width="96" height="18" viewBox="0 0 16 3" aria-hidden="true" shape-rendering="crispEdges" style={{ position: 'absolute', left: '136px', top: '366px', opacity: 0.22 }}>
        <path fill={INK} d="M3 0h10v1H3zM1 1h14v1H1zM3 2h10v1H3z" />
      </svg>
      <Avatar look={look} width={204} height={300} alive class="lk-av" label={`Your avatar: ${styleName || colourName}`} style={{ position: 'absolute', left: '82px', top: '96px' }} />

      <div class="lk-in px-panel" style={{ position: 'absolute', left: '48px', top: '20px', width: '272px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px 12px 12px' }}>
        <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>{editing ? `Looking good, ${name}!` : `Hi, ${name}!`}</span>
        <h1 style={{ margin: 0, fontSize: '20px', lineHeight: '24px', fontWeight: 700, whiteSpace: 'nowrap' }}>{editing ? 'Edit your look' : 'Make your avatar'}</h1>
      </div>

      <div class="lk-in" style={{ position: 'absolute', left: '330px', top: '20px', width: '466px', height: '296px', display: 'flex', flexDirection: 'column' }}>
        <div role="tablist" aria-label="Avatar parts" style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-end', gap: '12px', padding: '0 16px' }}>
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => onTab(t.id)}
                style={{
                  flex: '1 1 0', height: on ? '48px' : '40px', marginBottom: on ? '-4px' : '0', boxSizing: 'border-box',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '0 6px', border: 0, borderRadius: 0,
                  background: on ? '#FFFBF6' : '#DCCBF2', color: INK, fontSize: '16px', lineHeight: '16px', fontWeight: on ? 700 : 500, cursor: 'pointer',
                  boxShadow: on ? `0 -4px 0 0 ${INK}, -4px 0 0 0 ${INK}, 4px 0 0 0 ${INK}` : `${ring(INK, 4)}, inset 0 4px 0 0 #EEE6FA`,
                }}
              >
                <TabIcon id={t.id} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ flex: '1 1 auto', minHeight: 0, marginTop: '4px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 16px', background: '#FFFBF6', boxShadow: `${ring(INK, 4)}, 0 8px 0 0 ${INK}` }}>
          {hasStyles && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '16px', lineHeight: '16px', fontWeight: 700 }}>Style</span>
                <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>{styleName}</span>
              </div>
              <div role="group" aria-label="Styles, scroll for more" style={{ display: 'flex', gap: '8px', padding: '4px 4px 12px', marginBottom: '-8px', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x proximity' }}>
                {items.map((it) => {
                  const on = it.i === (part as { style: number }).style;
                  const [vb, w, h] = THUMB[tab as Exclude<CreatorTab, 'skin'>];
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
                        background: on ? '#DCCBF2' : '#FFF4EA',
                        boxShadow: on ? `${ring(INK, 4)}, 0 8px 0 0 ${INK}, inset 4px 4px 0 0 #EEE6FA` : ring('#E2D2DF', 4),
                      }}
                    >
                      <Avatar look={it.look} width={w} height={h} viewBox={vb} />
                      {on && (
                        <span style={{ position: 'absolute', top: '4px', right: '4px', width: '24px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: INK }}>
                          <Tick colour="#FFFBF6" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                      style={{ width: '44px', height: '44px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, borderRadius: 0, cursor: 'pointer', background: on ? '#FFF4EA' : 'transparent', boxShadow: on ? ring(INK, 4) : 'none' }}
                    >
                      <span style={{ width: '28px', height: '28px', background: sw.hex, boxShadow: ring(INK, 4) }} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <button class="lk-in px-btn pink" type="button" onClick={onConfirm} style={{ position: 'absolute', left: '640px', top: '332px', width: '156px', height: '44px', fontSize: '20px' }}>
        <Tick />
        <span>{editing ? 'Save' : 'Confirm'}</span>
      </button>
      {editing && (
        <button class="lk-in px-btn" type="button" onClick={onCancel} style={{ position: 'absolute', left: '472px', top: '332px', width: '148px', height: '44px', fontSize: '20px' }}>
          Cancel
        </button>
      )}
    </>
  );
}
