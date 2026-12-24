import React from 'react';

export type CardTint = 'none' | 'teal' | 'emerald' | 'amber' | 'crimson' | 'navy';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  interactive?: boolean;
  tint?: CardTint;
  padding?: CardPadding;
  as?: 'div' | 'section' | 'article';
}

const TINT_CLASSES: Record<CardTint, string> = {
  none: 'bg-white border-[#E2E8E5]',
  teal: 'bg-[#E6F4F0]/75 border-[#B7DDD3]',
  emerald: 'bg-[#E5F5EE]/75 border-[#B7E1CE]',
  amber: 'bg-[#FEF3E2]/80 border-[#F2D199]',
  crimson: 'bg-[#FDECEC]/80 border-[#F3BFBF]',
  navy: 'bg-[#0E2A47] border-[#0E2A47] text-white',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-3.5 sm:p-4',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export const Card = React.forwardRef<HTMLElement, CardProps>(
  (
    {
      interactive = false,
      tint = 'none',
      padding = 'md',
      as = 'div',
      className = '',
      children,
      ...rest
    },
    ref
  ) => {
    const classNames = [
      'civic-card',
      TINT_CLASSES[tint],
      PADDING_CLASSES[padding],
      interactive ? 'civic-card-interactive cursor-pointer' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    if (as === 'section') {
      return (
        <section ref={ref} className={classNames} {...rest}>
          {children}
        </section>
      );
    }

    if (as === 'article') {
      return (
        <article ref={ref} className={classNames} {...rest}>
          {children}
        </article>
      );
    }

    return (
      <div
        ref={ref as React.ForwardedRef<HTMLDivElement>}
        className={classNames}
        {...rest}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export default Card;
