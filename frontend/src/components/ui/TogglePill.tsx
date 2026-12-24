import type { ReactNode } from 'react';

export interface TogglePillProps {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: ReactNode;
  ariaLabel?: string;
}

export function TogglePill({ active, onClick, label, icon, ariaLabel }: TogglePillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={ariaLabel ?? label}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
        active
          ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
          : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
