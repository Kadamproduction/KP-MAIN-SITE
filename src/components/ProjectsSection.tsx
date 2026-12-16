'use client';

import { useRef, useState, useEffect } from 'react';
import LiveProjectButton from './LiveProjectButton';
import Image from '@/components/KpImage';

interface ProjectItem {
  id: string;
  number: string;
  name: string;
  category: string;
  images: {
    col1_img1: string;
    col1_img2: string;
    col2_img: string;
  };
  link: string;
}

const projectsData: ProjectItem[] = [
  {
    id: 'wedding-productions',
    number: '01',
    name: 'Royal Weddings',
    category: 'Wedding Production',
    images: {
      col1_img1: '/images/Untitled-design-13.png',
      col1_img2: '/images/Untitled-design-18_tdjp2b.png',
      col2_img: '/images/Untitled-design-21_atubxz.png'
    },
    link: 'https://github.com'
  },
  {
    id: 'festival-productions',
    number: '02',
    name: 'Cultural Festivals',
    category: 'Arena Production',
    images: {
      col1_img1: '/images/Untitled-design-20_sm7myc.png',
      col1_img2: '/images/Untitled-design-17_ubz6ho.png',
      col2_img: '/images/Untitled-design-15_bdfxt9.png'
    },
    link: 'https://github.com'
  },
  {
    id: 'concert-productions',
    number: '03',
    name: 'Live Concerts',
    category: 'Stadium Production',
    images: {
      col1_img1: '/images/Untitled-design-14_ogyqmd.png',
      col1_img2: '/images/Untitled-design-32_atcfrs.png',
      col2_img: '/images/Untitled-design-25_f2t475.png'
    },
    link: 'https://github.com'
  }
];

const STACK_Z_CLASS = [
  'kp-stack-z-0',
  'kp-stack-z-1',
  'kp-stack-z-2',
  'kp-stack-z-3',
  'kp-stack-z-4',
  'kp-stack-z-5',
  'kp-stack-z-6',
  'kp-stack-z-7',
  'kp-stack-z-8',
  'kp-stack-z-9',
];

export default function ProjectsSection() {
  const [projects, setProjects] = useState<ProjectItem[]>(projectsData);

  useEffect(() => {
    async function loadSignatures() {
      try {
        const res = await fetch("/api/public/data");
        if (!res.ok) throw new Error('API request failed');
        const data = await res.json();
        if (data.signatures && data.signatures.length > 0) {
          const mapped: ProjectItem[] = data.signatures.map((s: any) => ({
            id: s.id,
            number: s.number,
            name: s.name,
            category: s.category,
            images: {
              col1_img1: s.col1_img1,
              col1_img2: s.col1_img2,
              col2_img: s.col2_img
            },
            link: s.link || 'https://github.com'
          }));
          setProjects(mapped);
        }
      } catch (err) {
        console.error('Failed to load dynamic signatures:', err);
      }
    }
    loadSignatures();
  }, []);

  return (
    <section className="relative bg-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] -mt-10 sm:-mt-12 md:-mt-14 z-25 pt-12 pb-[10vh] gutter-x flex flex-col items-center">
      <div className="text-center max-w-2xl space-y-4 mb-6 md:mb-14 relative z-20">
        <h2 className="text-fluid-title font-normal uppercase tracking-wider text-white hero-heading">
          SIGNATURE PRODUCTIONS
        </h2>
        <p className="text-xs text-zinc-550 font-bold uppercase tracking-widest">Creating unforgettable atmospheres across different event genres</p>
      </div>

      {/* Sticky Stacking Cards Container */}
      <div className="w-full max-w-[80rem] relative">
        {projects.map((project, idx) => (
          <CardWrapper
            key={project.id}
            project={project}
            index={idx}
            totalCards={projects.length}
          />
        ))}
      </div>
    </section>
  );
}

interface CardWrapperProps {
  project: ProjectItem;
  index: number;
  totalCards: number;
}

function CardWrapper({ project, index, totalCards }: CardWrapperProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const img1Ref = useRef<HTMLDivElement>(null);
  const img2Ref = useRef<HTMLDivElement>(null);
  const mainImgRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  // How far the next card has slid over this one: 0 when it touches the bottom
  // edge, 1 when it sits exactly on top. Values are written through the CSSOM
  // from refs, so the server never emits an inline style attribute.
  useEffect(() => {
    const card = cardRef.current;
    const next = card?.nextElementSibling as HTMLElement | null;
    if (!card || !next) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const a = card.getBoundingClientRect();
      const b = next.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (a.bottom - b.top) / Math.max(1, a.height)));
      const recede = index !== totalCards - 1 && !prefersReducedMotion;

      const frameEl = frameRef.current;
      if (frameEl) {
        const scale = recede ? 1 - 0.04 * progress : 1;
        const lift = recede ? -14 * progress : 0;
        frameEl.style.transform = `translateY(${lift}px) scale(${scale})`;
      }

      const drift = prefersReducedMotion ? 0 : progress;
      if (img1Ref.current) {
        img1Ref.current.style.transform = `translateY(${-10 + 20 * drift}px) scale(1.08)`;
      }
      if (img2Ref.current) {
        img2Ref.current.style.transform = `translateY(${8 - 16 * drift}px) scale(1.08)`;
      }
      if (mainImgRef.current) {
        mainImgRef.current.style.transform = `translateY(${-14 + 28 * drift}px) scale(1.08)`;
      }
      if (veilRef.current) {
        veilRef.current.style.opacity = recede ? String(0.4 * progress) : '0';
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [index, totalCards, prefersReducedMotion]);

  const recede = index !== totalCards - 1 && !prefersReducedMotion;
  const zClass = STACK_Z_CLASS[Math.min(index, STACK_Z_CLASS.length - 1)] || 'kp-stack-z-0';

  return (
    <div ref={cardRef} className={`w-full sticky top-16 sm:top-20 ${zClass}`}>
      <div
        ref={frameRef}
        className="kp-project-card w-full bg-[#0C0C0C] rounded-[30px] sm:rounded-[40px] md:rounded-[50px] border border-[#D7E2EA]/40 p-4 sm:p-6 md:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden origin-top"
      >
        {/* Top Row Layout */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#D7E2EA]/10 pb-4 md:pb-6">
          <div className="flex items-center gap-4">
            <span className="text-4xl sm:text-6xl font-black text-[#D7E2EA]/20 leading-none">
              {project.number}
            </span>
            <div>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#D7E2EA]/60 block mb-1">
                {project.category}
              </span>
              <h3 className="text-lg sm:text-2xl font-black text-[#D7E2EA]">
                {project.name}
              </h3>
            </div>
          </div>

          <LiveProjectButton />
        </div>

        {/* Bottom Row Layout: 2-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-10 gap-4 mt-4 flex-1 items-stretch">
          {/* Left Column (40% width): 2 stacked images (Desktop only to prevent mobile cutoff) */}
          <div className="hidden md:flex md:col-span-4 flex-col gap-4 justify-between">
            <div className="relative w-full rounded-[20px] sm:rounded-[30px] overflow-hidden border border-white/5 shadow-md h-[140px] lg:h-[190px]">
              <div ref={img1Ref} className="kp-project-media absolute inset-0">
                <Image
                  src={project.images.col1_img1}
                  alt={`${project.name} preview 1`}
                  fill
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover filter brightness-[0.9]"
                />
              </div>
            </div>

            <div className="relative w-full rounded-[20px] sm:rounded-[30px] overflow-hidden border border-white/5 shadow-md h-[180px] lg:h-[250px]">
              <div ref={img2Ref} className="kp-project-media absolute inset-0">
                <Image
                  src={project.images.col1_img2}
                  alt={`${project.name} preview 2`}
                  fill
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover filter brightness-[0.9]"
                />
              </div>
            </div>
          </div>

          {/* Right Column (60% width on desktop, 100% on mobile): 1 tall image */}
          <div className="col-span-1 md:col-span-6 relative rounded-[20px] sm:rounded-[30px] overflow-hidden border border-white/5 shadow-md min-h-[180px] sm:min-h-[220px] md:min-h-0 aspect-[16/10] md:aspect-auto">
            <div ref={mainImgRef} className="kp-project-media absolute inset-0">
              <Image
                src={project.images.col2_img}
                alt={`${project.name} main cover`}
                fill
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover filter brightness-[0.9]"
              />
            </div>
          </div>
        </div>

        {recede && (
          <div
            ref={veilRef}
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-black opacity-0"
          />
        )}
      </div>
    </div>
  );
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  return reduced;
}
