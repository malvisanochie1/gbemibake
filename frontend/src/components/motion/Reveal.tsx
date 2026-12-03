'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { cn } from '@/lib/utils/format';

type RevealTag = 'div' | 'li' | 'article';

interface RevealProps {
  children: ReactNode;
  as?: RevealTag;
  delay?: number;
  className?: string;
}

/**
 * Rises into place once, just before it reaches the screen, so fast scrolling
 * never lands on an empty section. The motion itself is CSS (see .reveal in
 * globals.css); this component only flips a data attribute.
 */
export function Reveal({ children, as: Tag = 'div', delay = 0, className }: RevealProps) {
  const elementRef = useRef<HTMLElement | null>(null);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setIsShown(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px 15% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const style = { '--reveal-delay': `${Math.min(delay, 0.3)}s` } as CSSProperties;

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        elementRef.current = node;
      }}
      data-shown={isShown}
      style={style}
      className={cn('reveal', className)}
    >
      {children}
    </Tag>
  );
}
