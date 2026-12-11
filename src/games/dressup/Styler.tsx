// A compact look editor for the contest (patterned on the avatar Creator): Hair, Eyes and Outfit tabs, each with
// style thumbnails and colour swatches. It edits a copy of the look; skin stays your own.
import { useMemo, useState } from 'preact/hooks';
import { Avatar } from '../../avatar/Avatar';
import { COLOURS, itemsFor, type Look } from '../../avatar/catalog';
import { play } from '../../lib/sound';
import { Tick } from '../../ui/icons';
import { INK } from './art';

type Part = 'hair' | 'eyes' | 'outfit';
const TABS: { id: Part; label: string }[] = [{ id: 'hair', label: 'Hair' }, { id: 'eyes', label: 'Eyes' }, { id: 'outfit', label: 'Outfit' }];
// Thumbnail crop per tab (viewBox in art px) and size in screen px, as in the Creator.
const THUMB: Record<Part, [string, number, number]> = { hair: ['1 0 32 31', 50, 48], eyes: ['8 13 18 10', 48, 27], outfit: ['4 24 26 24', 46, 42] };
const ring = (c: string, w: number) => `0 -${w}px 0 0 ${c}, 0 ${w}px 0 0 ${c}, -${w}px 0 0 0 ${c}, ${w}px 0 0 0 ${c}`;

export function Styler({ look, onLook, hint }: { look: Look; onLook: (l: Look) => void; hint: string[] }) {
  const [tab, setTab] = useState<Part>('outfit');
  const part = look[tab];
  const set = (patch: Partial<Look[Part]>) => { play('tap'); onLook({ ...look, [tab]: { ...part, ...patch } }); };
  const items = useMemo(() => itemsFor(look.body)[tab].map((label, i) => ({ label, i, look: { ...look, [tab]: { ...look[tab], style: i } } as Look })), [tab, look]);
  const [vb, w, h] = THUMB[tab];
  return (
    <div style={{ flex: 'none', display: 'flex', flexDirection: 'column', margin: '0 12px' }}>
      <div role="tablist" aria-label="What to style" style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-end', gap: '6px', padding: '0 8px' }}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => { play('tap'); setTab(t.id); }}
              style={{
                flex: '1 1 0', height: on ? '48px' : '44px', marginBottom: on ? '-4px' : '0', boxSizing: 'border-box', padding: 0, border: 0, borderRadius: 0,
                background: on ? 'var(--cream)' : 'var(--lilac)', color: INK, fontFamily: 'inherit', fontSize: '16px', fontWeight: on ? 700 : 500, cursor: 'pointer',
                boxShadow: on ? `0 -4px 0 0 ${INK}, -4px 0 0 0 ${INK}, 4px 0 0 0 ${INK}` : `${ring(INK, 4)}, inset 0 4px 0 0 var(--lilac-light)`,
              }}>
              {t.label}
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 12px 12px', background: 'var(--cream)', boxShadow: `${ring(INK, 4)}, 0 8px 0 0 ${INK}` }}>
        <div role="group" aria-label="Styles, scroll for more" style={{ display: 'flex', gap: '8px', padding: '4px 4px 10px', margin: '0 -4px -6px', overflowX: 'auto', scrollbarWidth: 'none', scrollSnapType: 'x proximity' }}>
          {items.map((it) => {
            const on = it.i === part.style;
            return (
              <button key={it.label} type="button" aria-label={it.label} aria-pressed={on} onClick={() => set({ style: it.i })}
                style={{
                  position: 'relative', flex: 'none', width: '52px', height: '56px', scrollSnapAlign: 'start', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: 0, border: 0, borderRadius: 0, cursor: 'pointer', background: on ? 'var(--lilac)' : 'var(--cream-2)',
                  boxShadow: on ? `${ring(INK, 4)}, 0 6px 0 0 ${INK}, inset 4px 4px 0 0 var(--lilac-light)` : ring('var(--shade-3)', 4),
                }}>
                <Avatar look={it.look} width={w} height={h} viewBox={vb} />
                {on && <span style={{ position: 'absolute', top: '2px', right: '2px', width: '20px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: INK }}><Tick colour="var(--cream)" /></span>}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', lineHeight: '16px', fontWeight: 600, color: 'var(--ink-2)' }}>
          <span>{itemsFor(look.body)[tab][part.style]} · {COLOURS[tab][part.color].name}</span>
          {tab === 'outfit' && <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span aria-hidden="true" style={{ width: '8px', height: '8px', background: '#FFD86A', boxShadow: ring(INK, 2) }} />theme colour</span>}
        </div>
        <div role="radiogroup" aria-label={`${TABS.find((t) => t.id === tab)!.label} colour`} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '2px 8px' }}>
          {COLOURS[tab].map((sw, i) => {
            const on = i === part.color, hinted = tab === 'outfit' && hint.includes(sw.name);
            return (
              <div key={sw.hex} style={{ display: 'flex', justifyContent: 'center' }}>
                <button type="button" role="radio" aria-checked={on} aria-label={hinted ? `${sw.name}, a theme colour` : sw.name} onClick={() => set({ color: i })}
                  style={{ position: 'relative', width: '44px', height: '44px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, borderRadius: 0, cursor: 'pointer', background: on ? 'var(--cream-2)' : 'transparent', boxShadow: on ? ring(INK, 4) : 'none' }}>
                  <span style={{ width: '26px', height: '26px', background: sw.hex, boxShadow: ring(INK, 4) }} />
                  {hinted && <span aria-hidden="true" style={{ position: 'absolute', right: '1px', top: '1px', width: '8px', height: '8px', background: '#FFD86A', boxShadow: ring(INK, 2) }} />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
