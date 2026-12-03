'use client';

import { useState } from 'react';

import { BrandLogo } from '@/components/shared/BrandLogo';

/**
 * Plays on every full page load. The animation is pure CSS so the curtain
 * always clears, even if JavaScript is slow; tapping only speeds it up.
 */
export function IntroCurtain() {
  const [isSkipped, setIsSkipped] = useState(false);

  return (
    <div
      className="intro-curtain"
      data-skipped={isSkipped}
      onClick={() => setIsSkipped(true)}
      role="presentation"
    >
      <span className="intro-curtain__panel intro-curtain__panel--left" />
      <span className="intro-curtain__panel intro-curtain__panel--right" />
      <div className="intro-curtain__halo">
        <svg className="intro-curtain__ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" transform="rotate(-90 50 50)" />
        </svg>
        <span className="intro-curtain__logo flex justify-center text-[clamp(1.25rem,5vw,1.9rem)]">
          <BrandLogo showMotto />
        </span>
      </div>
    </div>
  );
}
