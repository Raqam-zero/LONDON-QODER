'use client';

import { useEffect, useRef, useState } from 'react';

type PreloaderPhase = 'playing' | 'exiting' | 'done';

const PLAYBACK_RATE = 1.65;
const HOLD_AFTER_END_MS = 120;
const EXIT_DURATION_MS = 720;
const SAFETY_TIMEOUT_MS = 3000;

// Module-level flag: persists across client-side Next.js route changes,
// so the intro video plays ONLY on the initial site load / hard refresh.
let hasPlayedIntro = false;

export default function Preloader({ ready }: { ready: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<PreloaderPhase>(() => (hasPlayedIntro ? 'done' : 'playing'));
  const [videoDone, setVideoDone] = useState(() => hasPlayedIntro);
  const exitedRef = useRef(hasPlayedIntro);

  // Skip immediately on subsequent client-side navigations or reduced-motion preference
  useEffect(() => {
    if (hasPlayedIntro) {
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) return;
    hasPlayedIntro = true;
    const t = setTimeout(() => {
      setVideoDone(true);
      setPhase('done');
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // Keep corner header logo hidden while the intro overlay is opaque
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

  // Play at a snappy pace and fall back gracefully if autoplay is blocked or stalled
  useEffect(() => {
    const video = videoRef.current;
    if (!video || phase !== 'playing' || hasPlayedIntro) return;

    video.playbackRate = PLAYBACK_RATE;

    const markDone = () => setVideoDone(true);
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        window.setTimeout(markDone, 600);
      });
    }

    const safetyTimer = window.setTimeout(markDone, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(safetyTimer);
  }, [phase]);

  // Smooth fade-out once both the page is ready and the intro video finishes
  useEffect(() => {
    if (!ready || !videoDone || exitedRef.current || phase === 'done') return;
    exitedRef.current = true;
    hasPlayedIntro = true;

    const holdTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, HOLD_AFTER_END_MS);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, HOLD_AFTER_END_MS + EXIT_DURATION_MS + 60);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(doneTimer);
    };
  }, [ready, videoDone, phase]);

  if (phase === 'done') return null;

  return (
    <div
      className={`preloader${phase === 'exiting' ? ' is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div className="preloader-video-wrap">
        <video
          ref={videoRef}
          className="preloader-video"
          src="/media/preloader.mp4"
          autoPlay
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={e => {
            e.currentTarget.playbackRate = PLAYBACK_RATE;
          }}
          onEnded={() => setVideoDone(true)}
          onError={() => setVideoDone(true)}
        />
      </div>
    </div>
  );
}
