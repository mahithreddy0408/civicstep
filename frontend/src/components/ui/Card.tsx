import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padded?: boolean;
  subtle?: boolean;
  children: ReactNode;
}

export function Card({
  interactive = false,
  padded = true,
  subtle = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border)] ${
        subtle
          ? 'bg-[var(--surface-subtle)]'
          : 'bg-[var(--surface)] shadow-[var(--shadow-xs)] [box-shadow:var(--shadow-xs),inset_0_1px_0_rgba(255,255,255,0.72)] dark:[box-shadow:var(--shadow-xs),inset_0_1px_0_rgba(255,255,255,0.04)]'
      } ${interactive ? 'civic-card-hover' : ''} ${padded ? 'p-5' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
