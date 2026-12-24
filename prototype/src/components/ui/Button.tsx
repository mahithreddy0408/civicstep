import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'teal'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'soft-emerald';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0E2A47] text-white border border-[#0E2A47] hover:bg-[#163B63] hover:border-[#163B63] active:bg-[#0A1F35] shadow-sm',
  teal:
    'bg-[#1E6B5C] text-white border border-[#1E6B5C] hover:bg-[#16574B] hover:border-[#16574B] active:bg-[#12483E] shadow-sm',
  secondary:
    'bg-white text-[#0E2A47] border border-[#CBD5D1] hover:bg-[#EEF4F2] hover:border-[#9FB6AE] active:bg-[#E2ECE8]',
  ghost:
    'bg-transparent text-[#43566A] border border-transparent hover:bg-[#EEF4F2] hover:text-[#0E2033] active:bg-[#E2ECE8]',
  danger:
    'bg-[#B91C1C] text-white border border-[#B91C1C] hover:bg-[#991B1B] hover:border-[#991B1B] active:bg-[#7F1D1D] shadow-sm',
  'soft-emerald':
    'bg-[#E5F5EE] text-[#0F7A52] border border-[#BCE3D2] hover:bg-[#D5EEE3] hover:border-[#9FD6BF] active:bg-[#C6E6D7]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs sm:text-sm gap-1.5 rounded-[10px]',
  md: 'min-h-[42px] px-4 py-2 text-sm gap-2 rounded-[12px]',
  lg: 'min-h-[48px] px-5 py-2.5 text-base gap-2.5 rounded-[14px]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      disabled,
      className = '',
      type = 'button',
      children,
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={[
          'civic-btn inline-flex items-center justify-center font-semibold leading-snug',
          'transition-all duration-150 ease-out cursor-pointer select-none',
          'disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
        )}
        <span className="truncate">{children}</span>
        {!loading && rightIcon && (
          <span className="shrink-0 inline-flex">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
