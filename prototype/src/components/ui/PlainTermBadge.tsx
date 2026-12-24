import React, { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import type { GlossaryTerm, Language } from '../../types/civic';

export interface PlainTermBadgeProps {
  glossaryTerm?: GlossaryTerm;
  term?: string;
  plain?: string;
  example?: string;
  lang?: Language;
  className?: string;
  children?: React.ReactNode;
}

const EXAMPLE_LABEL: Record<Language, string> = {
  en: 'Example',
  kn: 'ಉದಾಹರಣೆ',
  hi: 'उदाहरण',
};

export const PlainTermBadge: React.FC<PlainTermBadgeProps> = ({
  glossaryTerm,
  term,
  plain,
  example,
  lang = 'en',
  className = '',
  children,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const popoverId = useId();

  const resolvedTerm = glossaryTerm ? glossaryTerm.term[lang] : (term ?? '');
  const resolvedPlain = glossaryTerm ? glossaryTerm.plain[lang] : (plain ?? '');
  const resolvedExample = glossaryTerm ? glossaryTerm.example[lang] : example;

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!resolvedPlain) {
    return <span className={className}>{children ?? resolvedTerm}</span>;
  }

  return (
    <span ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        className={[
          'inline-flex items-center gap-1 rounded px-0.5 text-left font-medium text-[#1E6B5C]',
          'border-b-2 border-dotted border-[#0D9488] hover:bg-[#E6F4F0]/80',
          'transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0D9488]',
        ].join(' ')}
      >
        <span>{children ?? resolvedTerm}</span>
        <HelpCircle className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
      </button>

      {open && (
        <span
          id={popoverId}
          role="dialog"
          aria-label={resolvedTerm}
          className={[
            'absolute left-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-2 z-50',
            'block w-64 sm:w-72 max-w-[calc(100vw-2rem)]',
            'rounded-[14px] border border-[#B7DDD3] bg-white p-3.5 text-left',
            'shadow-[0_10px_30px_rgba(14,42,71,0.14),0_2px_6px_rgba(14,42,71,0.06)]',
          ].join(' ')}
        >
          <span className="flex items-start justify-between gap-2 mb-1.5">
            <span className="font-display font-bold text-sm text-[#0E2A47]">
              {resolvedTerm}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close explanation"
              className="rounded-md p-0.5 text-[#64748B] hover:bg-[#EEF4F2] hover:text-[#0E2033] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
          <span className="block text-xs sm:text-sm leading-relaxed text-[#43566A]">
            {resolvedPlain}
          </span>
          {resolvedExample && (
            <span className="mt-2 block rounded-[10px] bg-[#EEF4F2] px-2.5 py-1.5 text-xs text-[#0E2033]">
              <strong className="font-semibold text-[#1E6B5C]">
                {EXAMPLE_LABEL[lang]}:{' '}
              </strong>
              {resolvedExample}
            </span>
          )}
        </span>
      )}
    </span>
  );
};

export default PlainTermBadge;
