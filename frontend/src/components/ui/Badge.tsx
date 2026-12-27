import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'navy' | 'teal' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-subtle)] text-[var(--muted)] border border-[var(--border)]',
  navy: 'bg-[var(--brand-navy-soft)] text-[var(--brand-navy)] dark:text-[#93c5fd] border border-[var(--brand-navy)]/12',
  teal: 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] border border-[var(--brand-teal)]/18',
  success: 'bg-[var(--success-soft)] text-[var(--success)] border border-[var(--success)]/18',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/20',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/18',
  info: 'bg-[var(--info-soft)] text-[var(--info)] border border-[var(--info)]/18',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em] whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
