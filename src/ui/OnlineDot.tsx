// A friend with Locket open right now: a small green dot on the corner of their face.
export const OnlineDot = ({ size = 12 }: { size?: number }) => (
  <span aria-hidden="true" style={{ position: 'absolute', right: '-3px', bottom: '-3px', width: `${size}px`, height: `${size}px`, background: '#6CCB7A', boxShadow: 'var(--ring-2)' }} />
);
