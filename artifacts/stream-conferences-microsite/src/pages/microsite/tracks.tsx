import { sanitizeHtml } from '@/lib/sanitize';
import { useState, useEffect } from 'react';
import type { EventData } from './layout';
import { MicrositeHero } from '@/components/microsite-hero';
import { ExternalLink, ArrowRight, ArrowLeft, Layers } from 'lucide-react';

const SERVER_ORIGIN = import.meta.env.VITE_SERVER_ORIGIN || 'http://localhost:7867';
const mediaUrl = (u: string): string => (!u ? '' : u.startsWith('http') ? u : `${SERVER_ORIGIN}${u}`);

export function TracksPage({ event }: { event: EventData }) {
  const tracks = Array.isArray(event.tracks) ? event.tracks : [];
  
  // Initialize state directly from URL query param if present
  const [selectedIndex, setSelectedIndex] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const trackParam = params.get('track');
    if (trackParam !== null) {
      const idx = parseInt(trackParam, 10);
      if (!isNaN(idx) && idx >= 0 && idx < tracks.length) {
        return idx;
      }
    }
    return null;
  });

  // Keep state in sync with URL search params and browser back/forward buttons
  useEffect(() => {
    const updateFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const trackParam = params.get('track');
      if (trackParam !== null) {
        const idx = parseInt(trackParam, 10);
        if (!isNaN(idx) && idx >= 0 && idx < tracks.length) {
          setSelectedIndex(idx);
          return;
        }
      }
      setSelectedIndex(null);
    };

    updateFromUrl();
    window.addEventListener('popstate', updateFromUrl);
    return () => window.removeEventListener('popstate', updateFromUrl);
  }, [tracks.length]);

  const handleSelectTrack = (index: number) => {
    setSelectedIndex(index);
    const url = new URL(window.location.href);
    url.searchParams.set('track', index.toString());
    window.history.pushState({ track: index }, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToList = () => {
    setSelectedIndex(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('track');
    const newUrl = url.pathname + (url.search ? url.search : '') + url.hash;
    window.history.pushState({}, '', newUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // If a track is selected, render the dedicated Track Details View
  if (selectedIndex !== null && tracks[selectedIndex]) {
    const track = tracks[selectedIndex];
    return (
      <div className="w-full bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
        {/* Top Hero Banner with Track Name as Headline */}
        <MicrositeHero
          badge={`TRACK 0${selectedIndex + 1}`}
          title={track.title}
          tagline={`Official scientific scope, research topics, and presentation guidelines for ${event.title || 'this conference'}.`}
        />

        <div className="container-wide pt-4 sm:pt-6 pb-12 sm:pb-16 space-y-8 sm:space-y-10">
          {/* Header Row: Back Button */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleBackToList}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] font-semibold text-sm text-[hsl(var(--foreground))] hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition shadow-xs cursor-pointer"
            >
              <ArrowLeft size={16} /> Back to All Tracks
            </button>
          </div>

          {/* Track image floated right with the description wrapping beside it
              (same pattern as the venue page); text spans full width once it
              passes below the image. Stacks on small screens. */}
          <div className="card-glow rounded-3xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 sm:p-12 shadow-sm">
            {track.image && (
              <div className="w-full lg:w-[48%] xl:w-[45%] lg:max-w-[540px] lg:float-right lg:ml-8 lg:mb-6 mb-8">
                <div className="relative overflow-hidden rounded-2xl border border-[hsl(var(--border))] shadow-md aspect-[3/2] w-full bg-[hsl(var(--muted)/.2)]">
                  <img
                    src={mediaUrl(track.image)}
                    alt={track.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {track.description ? (
              <div
                className="prose prose-lg dark:prose-invert max-w-none text-[hsl(var(--foreground))] leading-relaxed text-base sm:text-lg text-justify"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(track.description) }}
              />
            ) : (
              <p className="text-[hsl(var(--muted-foreground))] opacity-75">No description provided for this track.</p>
            )}

            <div className="clear-both" />
          </div>

          {/* Last Links / Reference Links */}
          {Array.isArray(track.referenceLinks) && track.referenceLinks.length > 0 && (
            <div className="card-glow rounded-3xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 shadow-sm space-y-4">
              <h4 className="text-base font-bold uppercase tracking-wider text-[hsl(var(--primary))]">
                Track Resources & Reference Links
              </h4>
              <div className="flex flex-wrap gap-3 pt-2">
                {track.referenceLinks.map((link: any, li: number) => (
                  <a
                    key={li}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[hsl(var(--primary)/.1)] border border-[hsl(var(--primary)/.25)] px-5 py-2.5 text-sm font-semibold text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary))] hover:text-white transition shadow-xs"
                  >
                    <ExternalLink size={15} /> {link.label || (link as any).title || link.url}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main Tracks List Page View (Horizontal image left, content right layout as in screenshot 2)
  return (
    <div className="w-full bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <MicrositeHero
        badge="SCIENTIFIC TRACKS"
        title="Conference Tracks"
        tagline="Explore the thematic tracks, session domains, and interdisciplinary research areas."
      />

      <div className="container-wide py-4 sm:py-6">
        {tracks.length === 0 ? (
          <div className="py-12 text-center bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-2xl p-8">
            <p className="text-[hsl(var(--muted-foreground))] font-medium">No tracks available for this event yet.</p>
          </div>
        ) : (
          <div className="w-full space-y-6">
            {tracks.map((track, i) => (
              <div key={i} className="card-lift flex flex-col sm:flex-row items-start gap-6 sm:gap-8 p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-xs">
                {/* Left Side: Track Image or Number Badge */}
                {track.image ? (
                  <div className="w-full sm:w-60 md:w-72 aspect-[3/2] shrink-0 rounded-2xl overflow-hidden border border-[hsl(var(--border))] shadow-md bg-[hsl(var(--card))]">
                    <img
                      src={mediaUrl(track.image)}
                      alt={track.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-full sm:w-60 md:w-72 aspect-[3/2] shrink-0 rounded-2xl bg-[hsl(var(--primary)/.08)] border border-[hsl(var(--primary)/.18)] flex items-center justify-center text-4xl sm:text-5xl font-black text-[hsl(var(--primary))]  shadow-sm">
                    <Layers className="h-12 w-12 sm:h-14 sm:w-14" />
                  </div>
                )}

                {/* Right Side: Title, Clamped Description, Read More Button & Links */}
                <div className="flex-1 pt-1 space-y-3">
                  <h3 className="font-extrabold text-xl sm:text-2xl text-[hsl(var(--foreground))]  leading-snug">
                    {track.title}
                  </h3>
                  {track.description && (
                    <div
                      className="text-base sm:text-lg text-[hsl(var(--muted-foreground))] leading-relaxed line-clamp-3 text-justify"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(track.description) }}
                    />
                  )}

                  <div className="pt-2 flex items-center gap-4 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleSelectTrack(i)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-semibold text-xs uppercase tracking-wider hover:opacity-90 transition shadow-xs cursor-pointer"
                    >
                      Read More <ArrowRight size={14} />
                    </button>

                    {Array.isArray(track.referenceLinks) && track.referenceLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {track.referenceLinks.map((link: any, li: number) => (
                          <a
                            key={li}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--muted))] border border-[hsl(var(--border))] px-3.5 py-1.5 text-xs font-semibold text-[hsl(var(--foreground))] hover:text-[hsl(var(--primary))] transition-colors shadow-xs"
                          >
                            <ExternalLink size={12} /> {link.label || (link as any).title || link.url}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
