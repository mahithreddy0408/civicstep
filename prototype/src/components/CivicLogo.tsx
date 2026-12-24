import React from 'react';

export interface CivicLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  showWordmark?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, wordmark: 'text-lg', tagline: 'text-[9px]' },
  md: { icon: 36, wordmark: 'text-xl', tagline: 'text-[10px]' },
  lg: { icon: 48, wordmark: 'text-2xl', tagline: 'text-[11px]' },
  xl: { icon: 64, wordmark: 'text-3xl', tagline: 'text-xs' },
} as const;

export const CivicLogo: React.FC<CivicLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  inverted = false,
  className = '',
}) => {
  const preset = typeof size === 'number' ? null : SIZE_MAP[size];
  const iconSize = typeof size === 'number' ? size : preset!.icon;
  const wordmarkClass = preset ? preset.wordmark : 'text-xl';
  const taglineClass = preset ? preset.tagline : 'text-[10px]';

  const navyColor = inverted ? '#FFFFFF' : '#0E2A47';
  const tealColor = inverted ? '#5EEAD4' : '#1E6B5C';
  const brightTeal = inverted ? '#99F6E4' : '#0D9488';
  const lensFill = inverted ? 'rgba(94, 234, 212, 0.16)' : '#E6F4F0';
  const docFill = inverted ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF';
  const lineOpacity = inverted ? 0.35 : 0.25;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="CivicStep logo"
        className="shrink-0"
      >
        {/* Rounded document outline with folded corner in CivicStep Navy */}
        <path
          d="M14 8H35.5L47 19.5V50C47 52.7614 44.7614 55 42 55H14C11.2386 55 9 52.7614 9 50V13C9 10.2386 11.2386 8 14 8Z"
          fill={docFill}
          stroke={navyColor}
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        <path
          d="M35 8V16.5C35 18.433 36.567 20 38.5 20H47"
          stroke={navyColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle document copy lines */}
        <path
          d="M17.5 22H29.5"
          stroke={navyColor}
          strokeOpacity={lineOpacity}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M17.5 29H26.5"
          stroke={navyColor}
          strokeOpacity={lineOpacity * 0.85}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Magnifying glass in CivicStep Teal */}
        <circle
          cx="36"
          cy="39.5"
          r="12"
          fill={lensFill}
          stroke={tealColor}
          strokeWidth="3.4"
        />
        <path
          d="M44.8 48.3L52 55.5"
          stroke={tealColor}
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Checkmark inside magnifying lens */}
        <path
          d="M30.5 39.7L34.2 43.4L41.2 36.1"
          stroke={tealColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Right-pointing step arrow */}
        <path
          d="M49 39.5H57.5M54.2 35.8L58 39.5L54.2 43.2"
          stroke={brightTeal}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display font-extrabold tracking-tight ${wordmarkClass}`}
            style={{ lineHeight: 1.05 }}
          >
            <span style={{ color: navyColor }}>Civic</span>
            <span style={{ color: tealColor }}>Step</span>
          </span>
          {showTagline && (
            <span
              className={`mt-1 font-semibold uppercase tracking-[0.14em] ${taglineClass}`}
              style={{
                color: inverted ? 'rgba(255,255,255,0.72)' : '#64748B',
                lineHeight: 1.1,
              }}
            >
              Every Document. One Visit.
            </span>
          )}
        </span>
      )}
    </span>
  );
};

export default CivicLogo;
