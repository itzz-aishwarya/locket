// The board: fits `cols × rows` cards (4:5) into whatever space the screen has (the column is 640–1000 px tall).
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

const GAP_X = 10, GAP_Y = 12; // the vertical gap leaves room for each card's 5-px shadow

export function Grid({ cols, rows, children }: { cols: number; rows: number; children: (w: number, h: number) => ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setArea({ w: el.clientWidth - 40, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  let w = 0, h = 0;
  if (area) {
    w = Math.floor(Math.min((area.w - GAP_X * (cols - 1)) / cols, ((area.h - 8 - GAP_Y * (rows - 1)) / rows) * 0.8, 84));
    h = Math.floor(w * 1.25);
  }
  return (
    <div ref={box} style={{ flex: '1 1 0', minHeight: 0, overflow: 'hidden', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {w > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${w}px)`, gridAutoRows: `${h}px`, columnGap: `${GAP_X}px`, rowGap: `${GAP_Y}px`, paddingBottom: '6px' }}>
          {children(w, h)}
        </div>
      )}
    </div>
  );
}
