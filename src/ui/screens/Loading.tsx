import { useEffect, useState } from 'preact/hooks';
import { Emblem } from '../icons';

// Fills in uneven pixel-chunk steps (about 3 s) while the message changes; at 100% the bar gives way to the start button.
const message = (p: number) =>
  p >= 100 ? 'Ready!' : p < 30 ? 'Planting seeds…' : p < 60 ? 'Watering the flowers…' : p < 88 ? 'Polishing your locket…' : 'Almost ready…';

export function Loading({ onStart }: { onStart: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => {
        const next = Math.min(100, p + 4 + Math.round(Math.random() * 9));
        if (next >= 100) clearInterval(timer);
        return next;
      });
    }, 140);
    return () => clearInterval(timer);
  }, []);

  const done = progress >= 100;
  return (
    <div class="lk-in" style={{ position: 'absolute', left: 0, top: 0, bottom: '270px', width: '390px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ transform: 'scale(1.5)', margin: '28px 0' }}><Emblem /></span>
      <h1 class="on-scene-title" style={{ margin: '8px 0 0', fontSize: '60px', lineHeight: '68px', fontWeight: 700 }}>Locket</h1>
      <p class="on-scene-ink" style={{ margin: '14px 0 0', fontSize: '18px', lineHeight: '22px', fontWeight: 600 }}>A cozy hideout for your circle</p>
      <div style={{ height: '100px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {done ? (
          <button class="px-btn pink lk-pop-in" type="button" onClick={onStart} style={{ width: '240px', height: '52px', marginTop: '28px', fontSize: '22px' }}>
            Tap to start
          </button>
        ) : (
          <div class="px-bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={message(progress)} style={{ marginTop: '24px' }}>
            <i style={{ width: `${progress}%` }} />
            <span>{message(progress)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
