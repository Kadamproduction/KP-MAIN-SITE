'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from '@/components/KpImage';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface VibeItem {
  title: string;
  image: string;
}

const GAP = 24; // matches gap-6
const AUTOPLAY_MS = 4000;

/**
 * One-by-one image carousel.
 *
 * The track holds the set twice, so the next card is always ready at the right
 * edge. When the first copy runs out, the track jumps back to the real first
 * card with the transition switched off: the loop has no visible seam.
 *
 * Motion is written through the CSSOM from a ref, not a React style prop, so
 * the server renders no inline style attribute under the nonce CSP.
 */
export default function VibeCarousel({ items }: { items: VibeItem[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const count = items.length;

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  // Respect the visitor's motion preference: no autoplay, no slide animation.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Card width comes from responsive CSS classes; here we only measure one
  // card plus the gap so the next slide lands exactly.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const measure = () => {
      const card = viewport.querySelector<HTMLElement>('[data-vibe-card]');
      if (card) setStep(card.offsetWidth + GAP);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [count]);

  // Apply the track transform through the CSSOM. No style attribute is written
  // in the server HTML.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transform = `translate3d(-${index * step}px, 0, 0)`;
  }, [index, step]);

  const next = useCallback(() => {
    setIndex((current) => current + 1);
  }, []);

  const prev = useCallback(() => {
    if (indexRef.current === 0) {
      setAnimate(false);
      setIndex(count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimate(true);
          setIndex(count - 1);
        });
      });
    } else {
      setIndex((current) => current - 1);
    }
  }, [count]);

  // Autoplay. Paused on hover, on touch and while the visitor pages away.
  useEffect(() => {
    if (paused || reducedMotion || count < 2) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') next();
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, count, next]);

  const handleTransitionEnd = () => {
    if (indexRef.current >= count) {
      setAnimate(false);
      setIndex(indexRef.current - count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimate(true));
      });
    }
  };

  // Touch and pointer swipe.
  const startX = useRef<number | null>(null);
  const onTouchStart = (event: React.TouchEvent) => {
    startX.current = event.touches[0].clientX;
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    if (startX.current !== null) {
      const delta = startX.current - event.changedTouches[0].clientX;
      if (Math.abs(delta) > 40) {
        if (delta > 0) next();
        else prev();
      }
    }
    startX.current = null;
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), 2500);
  };

  useEffect(() => {
    return () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, []);

  if (count === 0) return null;

  const track = [...items, ...items];
  const noMotion = !animate || reducedMotion;

  return (
    <div>
      <div
        ref={viewportRef}
        className="w-full overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          ref={trackRef}
          className={`kp-vibe-track flex gap-6${noMotion ? ' kp-no-transition' : ''}`}
          onTransitionEnd={handleTransitionEnd}
        >
          {track.map((item, i) => (
            <div
              key={`${item.title}-${i}`}
              data-vibe-card
              aria-hidden={i >= count}
              className="kp-vibe-card w-full lg:w-[calc((100%-24px)/2)] flex-shrink-0 rounded-3xl overflow-hidden relative border border-white/5 bg-zinc-950/40 shadow-lg"
            >
              <div className="relative w-full aspect-[3/4]">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 1023px) 100vw, 50vw"
                  className="object-cover filter brightness-[0.85]"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent pointer-events-none" />
              <span className="absolute bottom-6 left-6 right-6 text-white font-normal tracking-widest text-sm uppercase">
                {item.title}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-4 mt-6">
        <div className="flex gap-3">
          <button
            onClick={prev}
            aria-label="Previous category"
            className="w-11 h-11 rounded-full bg-black border border-white/10 hover:border-purple-500/40 flex items-center justify-center text-white hover:bg-purple-500/10 transition-all cursor-pointer shadow-lg active:scale-95"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={next}
            aria-label="Next category"
            className="w-11 h-11 rounded-full bg-black border border-white/10 hover:border-pink-500/40 flex items-center justify-center text-white hover:bg-pink-500/10 transition-all cursor-pointer shadow-lg active:scale-95"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2">
          {items.map((item, i) => (
            <button
              key={item.title}
              onClick={() => setIndex(i)}
              aria-label={`Show ${item.title}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index % count === i ? 'w-6 bg-white' : 'w-1.5 bg-white/25'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
