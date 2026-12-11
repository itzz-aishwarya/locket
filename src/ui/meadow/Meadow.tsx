import './meadow.css';

// Side-view garden behind the first-run screens (decision 31: art px = 4 screen px).
// Layers back to front: sky → sun → clouds → hills → blossom tree → fence and grass → flowers → hearts and butterflies.

const HEART_COLOURS = [
  { edge: 'var(--pink-dark)', light: 'var(--pink-light)', fill: 'var(--pink)' },
  { edge: 'var(--pink-hot)', light: 'var(--pink-light)', fill: 'var(--pink-dark)' },
  { edge: '#ac78ae', light: '#e2d6f6', fill: 'var(--lilac-dark)' },
];
const HEARTS = [
  { left: 132, top: 352, delay: '0s', c: HEART_COLOURS[0] },
  { left: 572, top: 356, delay: '4.4s', c: HEART_COLOURS[1] },
  { left: 776, top: 344, delay: '8.8s', c: HEART_COLOURS[2] },
];

function HeartBubble({ left, top, delay, c }: (typeof HEARTS)[number]) {
  return (
    <div class="lk-hb" style={{ left: `${left}px`, top: `${top}px`, '--d': delay }}>
      <div class="lk-hw">
        <svg class="lk-heart" width="28" height="28" viewBox="0 0 7 7" shape-rendering="crispEdges">
          <path fill={c.edge} d="M0 1h1v1H0zM1 0h1v1H1zM3 1h1v1H3zM2 0h1v1H2zM4 0h1v1H4zM6 1h1v1H6zM5 0h1v1H5zM0 2h1v1H0zM6 2h1v1H6zM0 3h1v1H0zM1 4h1v1H1zM6 3h1v1H6zM5 4h1v1H5zM2 5h1v1H2zM4 5h1v1H4zM3 6h1v1H3z" />
          <path fill={c.light} d="M1 1h2v1H1zM4 1h2v1H4zM1 2h1v1H1zM5 2h1v1H5zM1 3h1v1H1z" />
          <path fill="#FFFFFF" d="M2 2h1v1H2z" />
          <path fill={c.fill} d="M3 2h2v1H3zM2 3h4v1H2zM2 4h3v1H2zM3 5h1v1H3z" />
        </svg>
        <svg class="lk-pop" width="28" height="28" viewBox="0 0 7 7" shape-rendering="crispEdges">
          <path fill="var(--pink-mid)" d="M3 0h1v1H3zM1 1h1v1H1zM5 1h1v1H5zM0 3h1v1H0zM6 3h1v1H6zM1 5h1v1H1zM5 5h1v1H5zM3 6h1v1H3z" />
          <path fill="#FFFFFF" d="M3 3h1v1H3z" />
          <path fill="var(--pink-light)" d="M3 2h1v1H3zM2 3h1v1H2zM4 3h1v1H4zM3 4h1v1H3z" />
        </svg>
      </div>
    </div>
  );
}

function Butterfly({ cls, edge, light, body }: { cls: string; edge: string; light: string; body: string }) {
  return (
    <svg class={cls} width="28" height="20" viewBox="0 0 7 5" shape-rendering="crispEdges">
      <g class="lk-fa">
        <path fill={edge} d="M0 1h1v1H0zM1 0h1v1H1zM3 1h1v1H3zM2 0h1v1H2zM4 0h1v1H4zM6 1h1v1H6zM5 0h1v1H5zM0 2h1v1H0zM1 3h1v1H1zM3 3h1v1H3zM6 2h1v1H6zM5 3h1v1H5zM2 4h1v1H2zM4 4h1v1H4z" />
        <path fill={light} d="M1 1h2v1H1zM4 1h2v1H4zM1 2h1v1H1zM5 2h1v1H5z" />
        <path fill={body} d="M2 2h1v1H2zM4 2h1v1H4zM2 3h1v1H2zM4 3h1v1H4z" />
        <path fill="var(--ink)" d="M3 2h1v1H3z" />
      </g>
      <g class="lk-fb">
        <path fill={edge} d="M3 1h1v1H3zM1 1h1v1H1zM2 0h1v1H2zM5 1h1v1H5zM4 0h1v1H4zM1 2h1v1H1zM2 3h1v1H2zM5 2h1v1H5zM4 3h1v1H4zM3 4h1v1H3z" />
        <path fill={light} d="M2 1h1v1H2zM4 1h1v1H4zM2 2h1v1H2zM4 2h1v1H4z" />
        <path fill="var(--ink)" d="M3 2h1v2H3z" />
      </g>
    </svg>
  );
}

export function Meadow() {
  return (
    <div class="meadow" aria-hidden="true">
      <div class="layer sky" />
      <div class="sun" />
      <div class="clouds" />
      <div class="layer back" />
      <div class="tree" />
      <div class="layer front" />
      <div class="sway sw0" />
      <div class="sway sw1" />
      <div class="sway sw2" />
      {HEARTS.map((h) => <HeartBubble key={h.left} {...h} />)}
      <Butterfly cls="lk-b1" edge="var(--pink-dark)" light="var(--pink-light)" body="var(--pink-mid)" />
      <Butterfly cls="lk-b2" edge="#ac78ae" light="#e2d6f6" body="var(--lilac-dark)" />
    </div>
  );
}
