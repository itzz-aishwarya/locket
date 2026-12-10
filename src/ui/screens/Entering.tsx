import { useEffect } from 'preact/hooks';
import { Emblem } from '../icons';

/** "Opening your locket…": a short loading moment before landing in your own garden (decision 32). */
export function Entering({ name, onDone }: { name: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div class="lk-in" style={{ position: 'absolute', left: 0, top: 0, bottom: '270px', width: '390px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <Emblem />
      <p class="on-scene-ink" style={{ margin: '16px 0 0', fontSize: '20px', lineHeight: '24px', fontWeight: 700 }}>Opening your locket…</p>
      <div class="px-bar" style={{ marginTop: '24px' }} role="progressbar" aria-label="Opening your locket">
        <i class="lk-fill" />
      </div>
      <p class="on-scene-ink" style={{ margin: '20px 0 0', fontSize: '16px', lineHeight: '20px', fontWeight: 600 }}>Finding your circle, {name}</p>
    </div>
  );
}
