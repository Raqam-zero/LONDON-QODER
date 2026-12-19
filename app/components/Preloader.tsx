'use client';

import { useEffect, useRef, useState } from 'react';

type PreloaderPhase = 'playing' | 'exiting' | 'done';

const HOLD_AFTER_END_MS = 180;
const EXIT_DURATION_MS = 900;
const SAFETY_TIMEOUT_MS = 4500;

export default function Preloader({ ready }: { ready: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<PreloaderPhase>('playing');
  const [videoDone, setVideoDone] = useState(false);
  const exitedRef = useRef(false);

  // Respect prefers-reduced-motion: finish immediately
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) return;
    const t = setTimeout(() => {
      setVideoDone(true);
      setPhase('done');
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // Keep corner header logo unobscured/clean during preloader exit
  useEffect(() => {
    const root = document.documentElement;
    if (phase === 'playing') {
      root.classList.add('is-preloader-active');
    } else {
      root.classList.remove('is-preloader-active');
    }
    return () => {
      root.classList.remove('is-preloader-active');
    };
  }, [phase]);

  // Attempt autoplay and fall back gracefully if blocked or stalled
  useEffect(() => {
    const video = videoRef.current;
    if (!video || phase !== 'playing') return;

    const markDone = () => setVideoDone(true);
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay blocked by browser policy: exit cleanly after brief hold
        window.setTimeout(markDone, 1200);
      });
    }

    const safetyTimer = window.setTimeout(markDone, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(safetyTimer);
  }, [phase]);

  // Transition out smoothly only once both the page is ready and the intro video completes
  useEffect(() => {
    if (!ready || !videoDone || exitedRef.current) return;
    exitedRef.current = true;

    const holdTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, HOLD_AFTER_END_MS);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, HOLD_AFTER_END_MS + EXIT_DURATION_MS);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(doneTimer);
    };
  }, [ready, videoDone]);

  if (phase === 'done') return null;

  return (
    <div
      className={`preloader${phase === 'exiting' ? ' is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div className="preloader-backdrop" />
      <div className="preloader-video-wrap">
        <video
          ref={videoRef}
          className="preloader-video"
          src="/media/preloader.mp4"
          autoPlay
          muted
          playsInline
          preload="auto"
          onEnded={() => setVideoDone(true)}
          onError={() => setVideoDone(true)}
        />
      </div>
    </div>
  );
}
