import React from 'react';

export interface MicrositeHeroProps {
  badge: string;
  title: string;
  tagline: string;
}

export function MicrositeHero({ badge, title, tagline }: MicrositeHeroProps) {
  return (
    <section className="relative overflow-hidden text-white pt-16 pb-8 sm:pt-24 sm:pb-12 md:pt-28 md:pb-12">
      {/* Hero colour layer. It stops 4px short of the bottom edge on purpose: at fractional
          display scaling (125% / 175%) the section edge lands between device pixels, and any
          hero colour reaching that edge shows as a thin tinted line under the wave. The wave
          below fills that strip with the page background colour instead. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 bottom-1 bg-[hsl(var(--hero-primary,var(--primary)))]" />

      {/* Ambient background glow */}
      {/* (Alpha is baked into the colours instead of using opacity-80: a translucent layer is
          composited separately and anti-aliases a 1px tinted column at the right edge when the
          page width is fractional.) */}
      <div className="absolute inset-x-0 top-0 bottom-1 pointer-events-none bg-gradient-to-br from-white/[0.08] via-transparent to-black/[0.08]" />

      {/* Left-Aligned Hero Content */}
      <div className="container-wide relative z-10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-extrabold uppercase tracking-widest mb-2 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-amber-300 animate-pulse" />
            <span>{badge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl  font-black tracking-tight text-white leading-tight drop-shadow-sm break-words">
            {title}
          </h1>

          {tagline && (
            <p className="mt-2.5 text-sm sm:text-lg text-white/95 leading-relaxed pl-3.5 sm:pl-4 border-l-2 border-white/40 max-w-2xl font-medium">
              {tagline}
            </p>
          )}
        </div>
      </div>

      {/* Razor-Sharp Organic SVG Wave Curve. Overshoots the section by 1px at the bottom and
          4px on each side (the section's overflow-hidden trims it) so the anti-aliased edges
          of the SVG never land inside the visible area. */}
      <div className="absolute -bottom-px -left-1 -right-1 overflow-hidden leading-none pointer-events-none z-10">
        <svg
          className="relative block w-full h-8 sm:h-10 md:h-12 text-[hsl(var(--background))]"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          fill="currentColor"
          shapeRendering="geometricPrecision"
        >
          <path d="M0,40 C320,145 640,90 960,35 C1160,15 1320,10 1440,20 L1440,160 L0,160 Z"></path>
        </svg>
      </div>
    </section>
  );
}
