'use client';

type ContactVisualVariant = 'signal' | 'blueprint' | 'network';

export default function ContactVisual({
  variant,
  className = '',
  dark = false,
}: {
  variant: ContactVisualVariant;
  className?: string;
  dark?: boolean;
}) {
  const toneClass = dark ? 'is-dark' : 'is-light';

  return (
    <div
      className={`contact-visual contact-visual--${variant} ${toneClass}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      {variant === 'signal' && (
        <svg viewBox="0 0 896 449" fill="none" xmlns="http://www.w3.org/2000/svg" className="contact-visual-svg">
          {/* Precision horizontal & vertical axis hairlines */}
          <line x1="64" y1="224.5" x2="832" y2="224.5" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />
          <line x1="448" y1="28" x2="448" y2="421" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />
          {/* Architectural coordinate ticks */}
          <line x1="168" y1="216" x2="168" y2="233" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="728" y1="216" x2="728" y2="233" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="440" y1="64" x2="456" y2="64" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="440" y1="385" x2="456" y2="385" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />

          {/* Expanding concentric signal waves */}
          <circle cx="448" cy="224.5" r="172" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="4 8" className="cv-spin-slow" />
          <circle cx="448" cy="224.5" r="126" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.3" />
          <circle cx="448" cy="224.5" r="78" stroke="currentColor" strokeOpacity="0.58" strokeWidth="1.4" />
          <circle cx="448" cy="224.5" r="32" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.5" />

          {/* Sweeping radar arc */}
          <g className="cv-spin-med">
            <path d="M 448 52.5 A 172 172 0 0 1 620 224.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="620" cy="224.5" r="5" fill="currentColor" />
          </g>

          {/* Left & right satellite relay nodes */}
          <g className="cv-float-a">
            <circle cx="168" cy="224.5" r="18" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.3" />
            <circle cx="168" cy="224.5" r="4.5" fill="currentColor" />
          </g>
          <g className="cv-float-b">
            <circle cx="728" cy="224.5" r="18" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.3" />
            <circle cx="728" cy="224.5" r="4.5" fill="currentColor" />
          </g>

          {/* Central pulsing beacon */}
          <circle cx="448" cy="224.5" r="14" stroke="currentColor" strokeWidth="1.5" className="cv-pulse" />
          <circle cx="448" cy="224.5" r="6" fill="currentColor" />
        </svg>
      )}

      {variant === 'blueprint' && (
        <svg viewBox="0 0 896 449" fill="none" xmlns="http://www.w3.org/2000/svg" className="contact-visual-svg">
          {/* Outer architectural frame brackets */}
          <path d="M 118 76 L 118 46 L 148 46" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />
          <path d="M 748 46 L 778 46 L 778 76" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />
          <path d="M 118 373 L 118 403 L 148 403" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />
          <path d="M 748 403 L 778 403 L 778 373" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.8" />

          {/* Subtle blueprint coordinate grid */}
          <line x1="156" y1="134" x2="740" y2="134" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
          <line x1="156" y1="224.5" x2="740" y2="224.5" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
          <line x1="156" y1="315" x2="740" y2="315" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
          <line x1="302" y1="68" x2="302" y2="381" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
          <line x1="448" y1="68" x2="448" y2="381" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
          <line x1="594" y1="68" x2="594" y2="381" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />

          {/* Isometric modular architecture planes */}
          <g className="cv-float-a">
            <polygon
              points="448,68 616,146 448,224 280,146"
              stroke="currentColor"
              strokeOpacity="0.88"
              strokeWidth="2"
            />
          </g>
          <g className="cv-float-b">
            <polygon
              points="448,146 616,224 448,302 280,224"
              stroke="currentColor"
              strokeOpacity="0.52"
              strokeWidth="1.8"
              strokeDasharray="6 6"
            />
          </g>
          <polygon
            points="448,224 616,302 448,380 280,302"
            stroke="currentColor"
            strokeOpacity="0.88"
            strokeWidth="2"
          />

          {/* Vertical structural connectors */}
          <line x1="448" y1="68" x2="448" y2="380" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" />
          <line x1="280" y1="146" x2="280" y2="302" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" />
          <line x1="616" y1="146" x2="616" y2="302" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" />

          {/* Precision vertex nodes */}
          <circle cx="448" cy="68" r="6" fill="currentColor" />
          <circle cx="616" cy="146" r="5" fill="currentColor" />
          <circle cx="280" cy="146" r="5" fill="currentColor" />
          <circle cx="448" cy="224" r="7" stroke="currentColor" strokeWidth="2" className="cv-pulse" />
          <circle cx="448" cy="380" r="6" fill="currentColor" />
        </svg>
      )}

      {variant === 'network' && (
        <svg viewBox="0 0 896 449" fill="none" xmlns="http://www.w3.org/2000/svg" className="contact-visual-svg">
          {/* Tilted elliptical orbital paths */}
          <ellipse
            cx="448"
            cy="224.5"
            rx="300"
            ry="112"
            transform="rotate(-14 448 224.5)"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          <ellipse
            cx="448"
            cy="224.5"
            rx="300"
            ry="112"
            transform="rotate(14 448 224.5)"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.4"
          />
          <ellipse
            cx="448"
            cy="224.5"
            rx="168"
            ry="168"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1.2"
            strokeDasharray="3 9"
            className="cv-spin-slow"
          />

          {/* Constellation connecting vectors */}
          <line x1="186" y1="168" x2="448" y2="224.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="710" y1="281" x2="448" y2="224.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="252" y1="316" x2="448" y2="224.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="644" y1="133" x2="448" y2="224.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />

          {/* Collaborator nodes */}
          <g className="cv-float-a">
            <circle cx="186" cy="168" r="24" stroke="currentColor" strokeOpacity="0.72" strokeWidth="1.5" />
            <circle cx="186" cy="168" r="5" fill="currentColor" />
            <circle cx="710" cy="281" r="24" stroke="currentColor" strokeOpacity="0.72" strokeWidth="1.5" />
            <circle cx="710" cy="281" r="5" fill="currentColor" />
          </g>

          <g className="cv-float-b">
            <circle cx="252" cy="316" r="16" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1.4" />
            <circle cx="252" cy="316" r="4" fill="currentColor" />
            <circle cx="644" cy="133" r="16" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1.4" />
            <circle cx="644" cy="133" r="4" fill="currentColor" />
          </g>

          {/* Central studio hub */}
          <circle cx="448" cy="224.5" r="44" stroke="currentColor" strokeOpacity="0.88" strokeWidth="1.8" />
          <circle cx="448" cy="224.5" r="22" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.3" className="cv-pulse" />
          <circle cx="448" cy="224.5" r="7" fill="currentColor" />
        </svg>
      )}
    </div>
  );
}
