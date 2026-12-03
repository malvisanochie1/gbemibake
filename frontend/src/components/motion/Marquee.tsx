import type { ReactNode } from 'react';

interface MarqueeProps {
  items: readonly string[];
  separator: ReactNode;
  className?: string;
}

/** Endless forward slide: the list is doubled so the loop never jumps back. */
export function Marquee({ items, separator, className }: MarqueeProps) {
  const sequence = [...items, ...items];

  return (
    <div className={className}>
      <div className="marquee-track flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
            {sequence.map((item, index) => (
              <li key={`${copy}-${index}`} className="flex items-center">
                <span className="px-6 sm:px-9">{item}</span>
                {separator}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
