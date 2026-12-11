'use client';

import { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, useReducedMotion } from 'framer-motion';
import LiveProjectButton from './LiveProjectButton';
import Image from 'next/image';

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

export default function ProjectsSection() {
  const [projects, setProjects] = useState<ProjectItem[]>(projectsData);

  useEffect(() => {
    async function loadSignatures() {
      try {
        const res = await fetch(`/api/public/data?t=${Date.now()}`);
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
        <h2 
          className="text-fluid-title font-normal uppercase tracking-wider text-white hero-heading"
          style={{ fontFamily: 'Space Grotesk, sans-serif' }}
        >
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
  const prefersReducedMotion = useReducedMotion();
  const cover = useMotionValue(0);

  // How far the next card has slid over this one: 0 when it touches the bottom
  // edge, 1 when it sits exactly on top. Read from the live DOM so the motion
  // follows the real scroll position instead of a guessed range.
  useEffect(() => {
    const card = cardRef.current;
    const next = card?.nextElementSibling as HTMLElement | null;
    if (!card || !next) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const a = card.getBoundingClientRect();
      const b = next.getBoundingClientRect();
      const progress = (a.bottom - b.top) / Math.max(1, a.height);
      cover.set(Math.min(1, Math.max(0, progress)));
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
  }, [cover]);

  // Every card but the last recedes as the next one slides over it. This runs
  // on phones too: only transforms are animated, so it stays smooth on cheap
  // hardware. Visitors who ask for less motion get a plain static stack.
  const recede = index !== totalCards - 1 && !prefersReducedMotion;
  const scale = useTransform(cover, [0, 1], recede ? [1, 0.96] : [1, 1]);
  const lift = useTransform(cover, [0, 1], recede ? [0, -14] : [0, 0]);
  const veil = useTransform(cover, [0, 1], recede ? [0, 0.4] : [0, 0]);

  // Slow drift inside the image frames while the card is being covered.
  const imgY = useTransform(cover, [0, 1], prefersReducedMotion ? [0, 0] : [-10, 10]);
  const imgAltY = useTransform(cover, [0, 1], prefersReducedMotion ? [0, 0] : [8, -8]);
  const mainY = useTransform(cover, [0, 1], prefersReducedMotion ? [0, 0] : [-14, 14]);

  return (
    <div
      ref={cardRef}
      className="w-full sticky top-16 sm:top-20"
      style={{ zIndex: index + 10 }}
    >
      <motion.div 
        style={{ scale, y: lift, transformOrigin: 'top center' }}
        className="w-full bg-[#0C0C0C] rounded-[30px] sm:rounded-[40px] md:rounded-[50px] border border-[#D7E2EA]/40 p-4 sm:p-6 md:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden"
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
              <h3 
                className="text-lg sm:text-2xl font-black text-[#D7E2EA]"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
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
              <motion.div className="absolute inset-0" style={{ y: imgY, scale: 1.08 }}>
                <Image 
                  src={project.images.col1_img1} 
                  alt={`${project.name} preview 1`}
                  fill
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover filter brightness-[0.9]"
                />
              </motion.div>
            </div>
            
            <div className="relative w-full rounded-[20px] sm:rounded-[30px] overflow-hidden border border-white/5 shadow-md h-[180px] lg:h-[250px]">
              <motion.div className="absolute inset-0" style={{ y: imgAltY, scale: 1.08 }}>
                <Image 
                  src={project.images.col1_img2} 
                  alt={`${project.name} preview 2`}
                  fill
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover filter brightness-[0.9]"
                />
              </motion.div>
            </div>
          </div>

          {/* Right Column (60% width on desktop, 100% on mobile): 1 tall image */}
          <div className="col-span-1 md:col-span-6 relative rounded-[20px] sm:rounded-[30px] overflow-hidden border border-white/5 shadow-md min-h-[180px] sm:min-h-[220px] md:min-h-0 aspect-[16/10] md:aspect-auto">
            <motion.div className="absolute inset-0" style={{ y: mainY, scale: 1.08 }}>
              <Image 
                src={project.images.col2_img} 
                alt={`${project.name} main cover`}
                fill
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover filter brightness-[0.9]"
              />
            </motion.div>
          </div>
        </div>

        {recede && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-black"
            style={{ opacity: veil }}
          />
        )}
      </motion.div>
    </div>
  );
}
