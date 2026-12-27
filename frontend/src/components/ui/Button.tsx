import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'teal' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--brand-navy)] text-white hover:bg-[var(--brand-navy-hover)] border border-transparent [box-shadow:var(--shadow-xs),inset_0_1px_0_rgba(255,255,255,0.16)]',
  teal: 'bg-[var(--brand-teal)] text-white hover:bg-[var(--brand-teal-hover)] border border-transparent [box-shadow:var(--shadow-xs),inset_0_1px_0_rgba(255,255,255,0.18)]',
  secondary:
    'bg-[var(--surface)] text-[var(--text)] border border-[var(--border-strong)]/80 hover:border-[var(--brand-teal)]/50 hover:bg-[var(--surface-subtle)] shadow-[var(--shadow-xs)]',
  ghost:
    'bg-transparent text-[var(--muted)] border border-transparent hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]',
  danger:
    'bg-[var(--danger)] text-white hover:opacity-90 border border-transparent shadow-[var(--shadow-xs)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-9.5 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    disabled,
    className = '',
    children,
    type = 'button',
    ...rest
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold tracking-[-0.005em] transition-all duration-150 active:scale-[0.98] select-none cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});
