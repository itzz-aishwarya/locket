import { ArrowRight, Pen } from '../icons';

export function Name({ name, onName, onNext }: { name: string; onName: (v: string) => void; onNext: () => void }) {
  const empty = !name.trim();
  return (
    <div class="lk-in" style={{ position: 'absolute', left: 0, top: '60px', width: '844px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <p class="on-scene-ink" style={{ margin: 0, fontSize: '16px', lineHeight: '20px', fontWeight: 600 }}>Welcome to Locket</p>
      <h1 class="on-scene-title" style={{ margin: '12px 0 0', fontSize: '28px', lineHeight: '36px', fontWeight: 700 }}>Hi! What should we call you?</h1>
      <p class="on-scene-ink" style={{ margin: '20px 0 0', fontSize: '16px', lineHeight: '20px', fontWeight: 600 }}>Your friends will see this in the garden and in chat.</p>
      <label class="px-field" style={{ width: '360px', height: '44px', marginTop: '28px' }}>
        <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>Name</span>
        <input
          type="text"
          maxLength={14}
          placeholder="Type your name"
          value={name}
          autoComplete="nickname"
          enterKeyHint="next"
          onInput={(e) => onName((e.target as HTMLInputElement).value.slice(0, 14))}
          onKeyDown={(e) => { if (e.key === 'Enter' && !empty) onNext(); }}
        />
        <Pen />
      </label>
      <button class="px-btn pink" type="button" disabled={empty} onClick={onNext} style={{ width: '156px', height: '44px', marginTop: '28px', fontSize: '20px' }}>
        <span>Next</span>
        <ArrowRight />
      </button>
    </div>
  );
}
