import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'navy' | 'teal' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--surface-subtle)] text-[var(--muted)] border border-[var(--border)]',
  navy: 'bg-[var(--brand-navy-soft)] text-[var(--brand-navy)] dark:text-[#93c5fd] border border-transparent',
  teal: 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] border border-transparent',
  success: 'bg-[var(--success-soft)] text-[var(--success)] border border-transparent',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning)] border border-transparent',
  danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border border-transparent',
  info: 'bg-[var(--info-soft)] text-[var(--info)] border border-transparent',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
