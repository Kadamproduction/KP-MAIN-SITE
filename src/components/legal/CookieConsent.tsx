"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Cookie, X } from "lucide-react";
import {
  CONSENT_EVENT,
  OPEN_SETTINGS_EVENT,
  readConsent,
  saveConsent,
} from "@/lib/legal";

export default function CookieConsent() {
  const [ready, setReady] = useState(false);
  const [banner, setBanner] = useState(false);
  const [panel, setPanel] = useState(false);
  const [external, setExternal] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const record = readConsent();
    setExternal(Boolean(record?.external));
    setBanner(!record);
    setReady(true);

    const open = () => {
      const current = readConsent();
      setExternal(Boolean(current?.external));
      setPanel(true);
      setBanner(false);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  const choose = useCallback((allowExternal: boolean) => {
    saveConsent(allowExternal);
    setExternal(allowExternal);
    setBanner(false);
    setPanel(false);
  }, []);

  // The notice is fixed at the bottom. Publish its height so the page reserves
  // the same room and the footer never sits under it permanently.
  useEffect(() => {
    const root = document.documentElement;
    const el = bannerRef.current;
    if (!banner || !el) {
      root.style.removeProperty("--kp-cookie-h");
      return;
    }
    const apply = () => root.style.setProperty("--kp-cookie-h", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--kp-cookie-h");
    };
  }, [banner]);

  if (!ready) return null;

  return (
    <>
      {banner && (
        <div
          ref={bannerRef}
          data-cookie-notice
          role="region"
          aria-label="Cookie notice"
          className="fixed inset-x-0 bottom-0 z-[9000] border-t border-white/10 bg-[#08080a]/98 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 shadow-[0_-20px_60px_rgba(0,0,0,0.6)] backdrop-blur-md print:hidden"
        >
          <div className="mx-auto flex max-w-5xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-zinc-400" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-zinc-300 md:text-sm">
                We use necessary cookies to run this site. The Google Map on our Contact page is
                external content and loads only if you allow it. No advertising or analytics
                trackers are used. Read the{" "}
                <Link href="/cookies" className="underline decoration-white/30 underline-offset-4 hover:text-white">
                  Cookie Policy
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => choose(false)}
                className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
              >
                Reject non-essential
              </button>
              <button
                type="button"
                onClick={() => choose(true)}
                className="min-h-11 rounded-xl bg-white px-4 text-xs font-bold uppercase tracking-wider text-black transition-colors hover:bg-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
              >
                Accept all
              </button>
              <button
                type="button"
                onClick={() => {
                  setBanner(false);
                  setPanel(true);
                }}
                className="min-h-11 rounded-xl px-3 text-xs font-semibold text-zinc-400 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white"
              >
                Manage
              </button>
            </div>
          </div>
        </div>
      )}

      {panel && (
        <div className="fixed inset-0 z-[9500] flex items-end justify-center bg-black/80 p-4 sm:items-center print:hidden">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-panel-title"
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0b0b0e] p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="cookie-panel-title" className="text-base font-semibold text-white">
                  Cookie settings
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Choose what may load. Necessary storage keeps the site and sign-in working.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPanel(false)}
                aria-label="Close cookie settings"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded-xl border border-white/10 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">Strictly necessary</p>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                    Always on
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Security, session and preference storage. These do not track you across sites.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 p-4">
                <input
                  type="checkbox"
                  checked={external}
                  onChange={(event) => setExternal(event.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-white"
                />
                <span>
                  <span className="block text-sm font-semibold text-white">External content</span>
                  <span className="mt-1 block text-xs leading-relaxed text-zinc-400">
                    Loads the Google Map on the Contact page. Google may set cookies and receive
                    your IP address. Off by default.
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => choose(false)}
                className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-white/10"
              >
                Reject non-essential
              </button>
              <button
                type="button"
                onClick={() => choose(external)}
                className="min-h-11 rounded-xl bg-white px-4 text-xs font-bold uppercase tracking-wider text-black transition-colors hover:bg-zinc-200"
              >
                Save choices
              </button>
            </div>
            <p className="mt-3 text-[11px] text-zinc-500">
              You can change this any time from the footer or the{" "}
              <Link href="/cookies" className="underline hover:text-zinc-300">
                Cookie Policy
              </Link>
              .
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export function CookieSettingsButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
      className={className}
    >
      Cookie settings
    </button>
  );
}

export function useConsentVersion() {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setVersion(readConsent()?.version ?? null);
    update();
    window.addEventListener(CONSENT_EVENT, update);
    return () => window.removeEventListener(CONSENT_EVENT, update);
  }, []);
  return version;
}
