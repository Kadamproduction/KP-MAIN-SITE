"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { CONSENT_EVENT, readConsent, saveConsent } from "@/lib/legal";

/**
 * Google Maps sets third-party cookies. It must not load before the visitor
 * allows external content, so this renders a click-to-load placeholder first.
 */
export default function MapEmbed({ query }: { query: string }) {
  const [allowed, setAllowed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setAllowed(Boolean(readConsent()?.external));
    sync();
    setMounted(true);
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  if (mounted && allowed) {
    return (
      <div className="w-full overflow-hidden rounded-3xl border-2 border-white/10 shadow-2xl">
        <iframe
          src={src}
          title="Kadam Production location on Google Maps"
          width="100%"
          height="400"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-[300px] w-full grayscale opacity-90 md:h-[400px]"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-[260px] w-full flex-col items-center justify-center gap-4 rounded-3xl border border-white/10 bg-zinc-900/40 p-6 text-center md:min-h-[320px]">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
        <MapPin className="h-5 w-5 text-white" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-semibold text-white">Google Map is not loaded</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-zinc-400">
          The map is external content from Google. It may set cookies and receive your IP address.
          It loads only after you allow external content.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => {
            saveConsent(true);
            setAllowed(true);
          }}
          className="min-h-11 rounded-xl bg-white px-5 text-xs font-bold uppercase tracking-wider text-black transition-colors hover:bg-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
        >
          Load Google Map
        </button>
        <Link
          href="/cookies"
          className="flex min-h-11 items-center justify-center rounded-xl border border-white/15 px-5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10"
        >
          Cookie Policy
        </Link>
      </div>
    </div>
  );
}
