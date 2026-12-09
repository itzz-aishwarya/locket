import { useMemo } from 'preact/hooks';
import type { Look } from './catalog';
import { SLOTS } from './catalog';
import { compose, type Composed } from './compose';

function Frame({ av, cls, blink }: { av: Composed; cls?: string; blink: boolean }) {
  return (
    <g class={cls}>
      {SLOTS.map((k) => (av.d[k] ? <path key={k} fill={av.c[k]} d={av.d[k]} /> : null))}
      {blink && (
        <g class="lk-bk">
          <path fill={av.c.s2} d={av.bk.s} />
          <path fill="#5A3A57" d={av.bk.k} />
        </g>
      )}
    </g>
  );
}

type Props = {
  look: Look;
  width: number;
  height: number;
  viewBox?: string;
  /** Idle life: blinks every few seconds and loose parts flutter with the wind gusts. */
  alive?: boolean;
  label?: string;
  class?: string;
  style?: Record<string, string | number>;
};

/** A crisp pixel avatar. With `alive`, two frames alternate on the wind rhythm and the eyes blink. */
export function Avatar({ look, width, height, viewBox = '0 0 34 50', alive = false, label, class: cls, style }: Props) {
  const still = useMemo(() => compose(look), [look]);
  const windy = useMemo(() => (alive ? compose(look, { breath: true }) : null), [look, alive]);
  return (
    <svg width={width} height={height} viewBox={viewBox} shape-rendering="crispEdges" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} class={cls} style={style}>
      {windy ? (
        <>
          <Frame av={still} cls="lk-a0" blink />
          <Frame av={windy} cls="lk-a1" blink />
        </>
      ) : (
        <Frame av={still} blink={false} />
      )}
    </svg>
  );
}
