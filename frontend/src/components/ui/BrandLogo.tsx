export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-8 w-8 p-1 rounded-lg',
  md: 'h-9 w-9 p-1.5 rounded-xl',
  lg: 'h-11 w-11 p-2 rounded-2xl',
};

/**
 * Renders the official CivicStep mark inside a rounded tile with padding
 * so border-radius never clips the edge-to-edge PNG artwork.
 */
export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <div
      className={`shrink-0 flex items-center justify-center bg-white border border-[var(--border)] shadow-[var(--shadow-xs)] ${sizeClasses[size]} ${className}`}
    >
      <img
        src="/civicstep-logo.png"
        alt="CivicStep"
        className="h-full w-full object-contain select-none"
      />
    </div>
  );
}
