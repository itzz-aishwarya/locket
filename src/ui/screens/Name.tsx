import { useState } from 'preact/hooks';
import { ArrowRight, Pen } from '../icons';

// In landscape the phone keyboard covers more than half the screen, so while typing the
// field and Next move up side by side, above the keyboard. The tree stays the same so the field keeps focus.
export function Name({ name, onName, onNext, onCode }: { name: string; onName: (v: string) => void; onNext: () => void; onCode?: () => void }) {
  const [typing, setTyping] = useState(false);
  const empty = !name.trim();
  const hideWhileTyping = typing ? { display: 'none' } : {};

  return (
    <div class={typing ? '' : 'lk-in'} style={{ position: 'absolute', left: 0, top: typing ? '70px' : 0, bottom: typing ? undefined : '270px', width: '390px', boxSizing: 'border-box', padding: '0 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: typing ? undefined : 'center', textAlign: 'center' }}>
      <p class="on-scene-ink" style={{ margin: 0, fontSize: '16px', lineHeight: '20px', fontWeight: 600, ...hideWhileTyping }}>Welcome to Locket</p>
      <h1 class="on-scene-title" style={{ margin: typing ? 0 : '12px 0 0', fontSize: typing ? '20px' : '28px', lineHeight: typing ? '28px' : '36px', fontWeight: 700 }}>
        {typing ? 'What should we call you?' : 'Hi! What should we call you?'}
      </h1>
      <p class="on-scene-ink" style={{ margin: '20px 0 0', fontSize: '16px', lineHeight: '20px', fontWeight: 600, ...hideWhileTyping }}>Your friends will see this in the garden and in chat.</p>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: typing ? '16px' : '28px', marginTop: typing ? '16px' : '28px' }}>
        <label class="px-field" style={{ width: '330px', height: '44px' }}>
          <span style={{ fontSize: '12px', lineHeight: '16px', fontWeight: 700, color: 'var(--ink-2)' }}>Name</span>
          <input
            type="text"
            maxLength={14}
            placeholder="Type your name"
            value={name}
            autoComplete="nickname"
            enterKeyHint="done"
            onFocus={() => { setTyping(true); requestAnimationFrame(() => window.scrollTo(0, 0)); }}
            onBlur={() => { setTyping(false); window.scrollTo(0, 0); }}
            onInput={(e) => onName((e.target as HTMLInputElement).value.slice(0, 14))}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || empty) return;
              (e.target as HTMLInputElement).blur();
              onNext();
            }}
          />
          <Pen />
        </label>
        <button
          class="px-btn pink"
          type="button"
          disabled={empty}
          onPointerDown={(e) => e.preventDefault() /* keep the keyboard from closing before the tap lands */}
          onClick={onNext}
          style={{ width: '156px', height: '44px', fontSize: '20px' }}
        >
          <span>Next</span>
          <ArrowRight />
        </button>
      </div>
      {onCode && (
        <button type="button" onClick={onCode} class="on-scene-ink" style={{ marginTop: '20px', padding: '4px 8px', border: 0, background: 'transparent', fontFamily: 'inherit', fontSize: '16px', lineHeight: '20px', fontWeight: 700, textDecoration: 'underline', color: 'inherit', cursor: 'pointer', ...hideWhileTyping }}>
          Moving from another phone? Enter your code
        </button>
      )}
    </div>
  );
}
