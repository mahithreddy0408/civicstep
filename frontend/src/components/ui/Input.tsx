import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, leftIcon, rightSlot, className = '', id, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[var(--text)]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 text-[var(--muted)]">{leftIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={`h-10 w-full rounded-xl border bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--muted-subtle)] transition ${
            error
              ? 'border-[var(--danger)]'
              : 'border-[var(--border)] hover:border-[var(--border-strong)] focus:border-[var(--brand-teal)]'
          } ${leftIcon ? 'pl-9' : 'pl-3.5'} ${rightSlot ? 'pr-10' : 'pr-3.5'} ${className}`}
          {...rest}
        />
        {rightSlot && <span className="absolute right-2.5 flex items-center">{rightSlot}</span>}
      </div>
      {error ? (
        <p className="text-xs text-[var(--danger)]">{error}</p>
      ) : (
        helperText && <p className="text-xs text-[var(--muted)]">{helperText}</p>
      )}
    </div>
  );
});
