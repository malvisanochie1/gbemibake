'use client';

import { useEffect, useRef, useState } from 'react';

import { BrandLogo } from '@/components/shared/BrandLogo';

/**
 * Plays on every full page load: a fruit parfait is layered into its cup,
 * the logo settles in as the lid closes, then the curtain parts.
 *
 * The timeline is pure CSS so the curtain always clears, even if JavaScript
 * or the video is slow; tapping only speeds it up. When the browser blocks
 * autoplay (low power mode, data saver), the finished parfait is shown still.
 */
export function IntroCurtain() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isSkipped, setIsSkipped] = useState(false);
  const [isStill, setIsStill] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.play().catch(() => setIsStill(true));
  }, []);

  return (
    <div
      className="intro-curtain"
      data-skipped={isSkipped}
      onClick={() => setIsSkipped(true)}
      role="presentation"
    >
      <span className="intro-curtain__panel intro-curtain__panel--left" />
      <span className="intro-curtain__panel intro-curtain__panel--right" />

      <div className="intro-curtain__stage">
        <div className="intro-curtain__media" data-still={isStill}>
          <video
            ref={videoRef}
            className="intro-curtain__video"
            autoPlay
            muted
            playsInline
            preload="auto"
            poster="/intro/parfait-start.webp"
            aria-hidden="true"
            disablePictureInPicture
          >
            <source src="/intro/parfait.webm" type="video/webm" />
            <source src="/intro/parfait.mp4" type="video/mp4" />
          </video>
        </div>
        <span className="intro-curtain__logo flex justify-center text-[clamp(1.1rem,4.4vw,1.6rem)]">
          <BrandLogo showMotto />
        </span>
      </div>
    </div>
  );
}
