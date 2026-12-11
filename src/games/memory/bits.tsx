// Small shared pieces for Memory Locket's screens.
import type { ComponentChildren } from 'preact';
import type { Look } from '../../avatar/catalog';
import { Avatar } from '../../avatar/Avatar';

export const INK = 'var(--ink)';
export const R2 = 'var(--ring-2)';
export const RAISED = 'var(--ring-4), 0 6px 0 0 var(--ink)';
export const DIM = { top: 'calc(-1 * var(--top-shift, 0px))' };
export const card = { background: 'var(--cream)', boxShadow: RAISED, padding: '14px', boxSizing: 'border-box' } as const;
export const note = { fontSize: '13px', lineHeight: '17px', fontWeight: 600, color: 'var(--ink-2)' } as const;
/** Pair colours in a duel: the host's finds are pink, the guest's blue. Solo finds are gold. */
export const TINT = { solo: '#FFF0C2', 0: 'var(--pink-light)', 1: '#D6ECFA' } as const;
export const SEAT_COLOUR = { 0: 'var(--pink-mid)', 1: '#8FC8EE' } as const;

export const Chip = ({ label, value, bg = 'var(--cream)' }: { label: string; value: ComponentChildren; bg?: string }) => (
  <span style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4px 0 6px', background: bg, boxShadow: 'var(--ring-4)' }}>
    <span style={{ fontSize: '12px', lineHeight: '14px', fontWeight: 700, color: 'var(--ink-2)' }}>{label}</span>
    <b role="status" style={{ fontSize: '20px', lineHeight: '24px' }}>{value}</b>
  </span>
);

export const Face = ({ look, size }: { look?: Look; size: number }) => (
  <span aria-hidden="true" style={{ flex: 'none', width: `${size}px`, height: `${size}px`, overflow: 'hidden', background: 'var(--pink-light)', boxShadow: R2 }}>{look && <Avatar look={look} width={size} height={size} viewBox="6 2 22 22" />}</span>
);
