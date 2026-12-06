'use client';

import { useEffect, useRef } from 'react';
import WorkType from './WorkType';

export default function WordSwap({
  words,
  currentIndex,
  className = '',
}: {
  words: string[];
  currentIndex: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const items = [...el.querySelectorAll<HTMLElement>('.contact-word-item')];
      let maxW = 0;
      let maxH = 0;
      for (const item of items) {
        if (item.offsetWidth > maxW) maxW = item.offsetWidth;
        if (item.offsetHeight > maxH) maxH = item.offsetHeight;
      }
      if (maxW > 0) el.style.width = `${maxW}px`;
      if (maxH > 0) el.style.height = `${maxH}px`;
    };

    measure();
    void document.fonts.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [words]);

  return (
    <span ref={containerRef} className={`contact-word-swap${className ? ` ${className}` : ''}`}>
      {words.map((word, index) => {
        const state = index < currentIndex ? 'is-prev' : index === currentIndex ? 'is-active' : 'is-next';
        return (
          <span key={`${word}-${index}`} className={`contact-word-item ${state}`} aria-hidden={index !== currentIndex}>
            <WorkType text={word} />
          </span>
        );
      })}
    </span>
  );
}
