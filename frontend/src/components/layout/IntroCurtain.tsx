'use client';

import { useEffect, useRef, useState } from 'react';

import { BrandLogo } from '@/components/shared/BrandLogo';

const RING_LENGTH = 301.6;
/** How long the film runs; used when the browser will not play it. */
const FILM_SECONDS = 2.5;

type Phase = 'filling' | 'filled' | 'diving' | 'gone';

/**
 * Plays on every full page load: the parfait fills inside a gold ring that
 * completes with it, the name rises, then the camera dives into the cup and
 * the page opens from the middle.
 *
 * A CSS failsafe hides the intro after a few seconds whatever happens, so it
 * can never get stuck; tapping skips it. When autoplay is blocked (low power
 * mode, data saver), the finished parfait shows and the ring runs on a clock.
 */
export function IntroCurtain() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const [phase, setPhase] = useState<Phase>('filling');
  const [isStill, setIsStill] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let frame = 0;
    const timers: number[] = [];
    let isFinished = false;

    const drawRing = (progress: number) => {
      const angle = progress * Math.PI * 2 - Math.PI / 2;
      ringRef.current?.setAttribute('stroke-dashoffset', String(RING_LENGTH * (1 - progress)));
      dotRef.current?.setAttribute('cx', String(50 + 48 * Math.cos(angle)));
      dotRef.current?.setAttribute('cy', String(50 + 48 * Math.sin(angle)));
    };

    const finish = () => {
      if (isFinished) return;
      isFinished = true;
      cancelAnimationFrame(frame);
      drawRing(1);
      setPhase('filled');
      timers.push(window.setTimeout(() => setPhase('diving'), 1000));
      timers.push(window.setTimeout(() => setPhase('gone'), 2100));
    };

    const followFilm = () => {
      drawRing(Math.min(1, video.currentTime / (video.duration || FILM_SECONDS)));
      if (!video.ended) frame = requestAnimationFrame(followFilm);
    };

    const runOnClock = () => {
      setIsStill(true);
      const startedAt = performance.now();
      const step = () => {
        const progress = Math.min(1, (performance.now() - startedAt) / (FILM_SECONDS * 1000));
        drawRing(progress);
        if (progress < 1) frame = requestAnimationFrame(step);
        else finish();
      };
      frame = requestAnimationFrame(step);
    };

    video.addEventListener('ended', finish);
    video
      .play()
      .then(() => {
        frame = requestAnimationFrame(followFilm);
      })
      .catch(runOnClock);

    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(window.clearTimeout);
      video.removeEventListener('ended', finish);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div className="intro" data-phase={phase} onClick={() => setPhase('gone')} role="presentation">
      <div className="intro__stage">
        <div className="intro__dial">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="intro__track" cx="50" cy="50" r="48" />
            <circle
              ref={ringRef}
              className="intro__ring"
              cx="50"
              cy="50"
              r="48"
              transform="rotate(-90 50 50)"
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH}
            />
            <circle ref={dotRef} className="intro__dot" cx="50" cy="2" r="1.9" />
          </svg>
          <div className="intro__film" data-still={isStill}>
            <video
              ref={videoRef}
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
        </div>
        <span className="intro__logo flex justify-center text-[clamp(1.1rem,4.4vw,1.6rem)]">
          <BrandLogo showMotto />
        </span>
      </div>
    </div>
  );
}
