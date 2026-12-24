import React from 'react';

export type BadgeVariant =
  | 'emerald'
  | 'amber'
  | 'crimson'
  | 'teal'
  | 'navy'
  | 'offline'
  | 'neutral';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, { wrap: string; dot: string }> = {
  emerald: {
    wrap: 'bg-[#E5F5EE] text-[#0F7A52] border-[#BCE3D2]',
    dot: 'bg-[#0F7A52]',
  },
  amber: {
    wrap: 'bg-[#FEF3E2] text-[#B45309] border-[#F2D199]',
    dot: 'bg-[#B45309]',
  },
  crimson: {
    wrap: 'bg-[#FDECEC] text-[#B91C1C] border-[#F3BFBF]',
    dot: 'bg-[#B91C1C]',
  },
  teal: {
    wrap: 'bg-[#E6F4F0] text-[#1E6B5C] border-[#B7DDD3]',
    dot: 'bg-[#0D9488]',
  },
  navy: {
    wrap: 'bg-[#0E2A47] text-white border-[#0E2A47]',
    dot: 'bg-[#5EEAD4]',
  },
  offline: {
    wrap: 'bg-[#F4F1EA] text-[#5B4D32] border-[#DED5C2]',
    dot: 'bg-[#C27A14]',
  },
  neutral: {
    wrap: 'bg-[#EEF4F2] text-[#43566A] border-[#D7E2DE]',
    dot: 'bg-[#64748B]',
  },
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px] gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  dot = false,
  icon,
  className = '',
  children,
  ...rest
}) => {
  const styles = VARIANT_CLASSES[variant];

  return (
    <span
      className={[
        'inline-flex items-center font-semibold rounded-full border leading-tight whitespace-nowrap',
        styles.wrap,
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${styles.dot}`}
          aria-hidden="true"
        />
      )}
      {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
