import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'center' | 'sheet';
  footer?: React.ReactNode;
  hideCloseButton?: boolean;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  size = 'md',
  variant = 'center',
  footer,
  hideCloseButton = false,
  children,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    requestAnimationFrame(() => {
      panelRef.current?.focus();
    });

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  const isSheet = variant === 'sheet';

  return (
    <AnimatePresence>
      {open && (
        <div
          className={[
            'fixed inset-0 z-50 flex',
            isSheet
              ? 'items-end sm:items-center justify-center sm:p-4'
              : 'items-center justify-center p-4',
          ].join(' ')}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={description ? descriptionId : undefined}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0E2A47]/45 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={
              reducedMotion
                ? { opacity: 0 }
                : isSheet
                  ? { opacity: 0, y: 28 }
                  : { opacity: 0, scale: 0.96, y: 10 }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : isSheet
                  ? { opacity: 0, y: 24 }
                  : { opacity: 0, scale: 0.97, y: 8 }
            }
            transition={{
              duration: reducedMotion ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={[
              'relative z-10 w-full flex flex-col max-h-[90vh]',
              'bg-white border border-[#E2E8E5] shadow-[0_24px_60px_rgba(14,42,71,0.22)]',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]',
              isSheet
                ? 'rounded-t-[24px] sm:rounded-[20px]'
                : 'rounded-[20px]',
              SIZE_CLASSES[size],
            ].join(' ')}
          >
            {(title || description || !hideCloseButton) && (
              <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E2E8E5]">
                <div className="min-w-0">
                  {title && (
                    <h2
                      id={titleId}
                      className="font-display text-lg font-bold text-[#0E2A47] leading-snug"
                    >
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p
                      id={descriptionId}
                      className="mt-1 text-sm text-[#43566A] leading-relaxed"
                    >
                      {description}
                    </p>
                  )}
                </div>

                {!hideCloseButton && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-[#43566A] hover:bg-[#EEF4F2] hover:text-[#0E2033] transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#E2E8E5] bg-[#F6F8F7] rounded-b-[20px]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
