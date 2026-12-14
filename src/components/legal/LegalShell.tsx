import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SpotlightNavbar from "@/components/SpotlightNavbar";
import Footer from "@/components/Footer";
import { BUSINESS, LEGAL_EFFECTIVE, LEGAL_LINKS, LEGAL_VERSION } from "@/lib/legal";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

export default function LegalShell({
  title,
  intro,
  sections,
  children,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
  children?: React.ReactNode;
}) {
  return (
    <>
      <div className="print:hidden">
        <SpotlightNavbar />
      </div>
      <main className="relative min-h-screen bg-black text-white print:bg-white print:text-black">
        <section className="border-b border-white/5 bg-gradient-to-b from-zinc-900/60 via-black to-black">
          <div className="shell pb-10 pt-28 md:pb-14 md:pt-36">
            <div className="mb-8 flex items-center justify-between gap-4">
              <Link href="/" className="flex min-h-11 items-center gap-3 rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="Kadam Production logo"
                  width={44}
                  height={44}
                  className="logo-small shrink-0 object-contain"
                />
                <span className="text-sm font-semibold tracking-tight text-white">Kadam Production</span>
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-semibold text-zinc-400 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to home
              </Link>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-zinc-500">
              Legal · Kadam Production
            </p>
            <h1 className="mt-3 text-fluid-title font-semibold tracking-tight">{title}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-zinc-400">{intro}</p>
            <p className="mt-5 text-xs text-zinc-500">
              Effective {LEGAL_EFFECTIVE} · Version {LEGAL_VERSION}
            </p>
          </div>
        </section>

        <div className="shell grid gap-10 py-10 md:py-14 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-500">
              On this page
            </p>
            <nav aria-label="Contents" className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {sections.map((section, index) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 lg:min-h-9"
                >
                  <span className="mr-2 tabular-nums text-zinc-600">{String(index + 1).padStart(2, "0")}</span>
                  {section.title}
                </a>
              ))}
            </nav>
            <div className="mt-6 hidden rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs leading-relaxed text-zinc-400 lg:block">
              <p className="font-semibold text-white">Questions or requests</p>
              <a href={`mailto:${BUSINESS.email}`} className="mt-1 block break-all text-zinc-300 underline">
                {BUSINESS.email}
              </a>
              <p className="mt-2">We reply within 7 days.</p>
            </div>
          </aside>

          <article className="min-w-0 space-y-10">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <h2 className="text-lg font-semibold tracking-tight text-white md:text-xl">
                  <span className="mr-2 tabular-nums text-zinc-600">{String(index + 1).padStart(2, "0")}</span>
                  {section.title}
                </h2>
                <div className="legal-prose mt-3 space-y-3 text-sm leading-relaxed text-zinc-300">
                  {section.body}
                </div>
              </section>
            ))}

            {children}

            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-sm font-semibold text-white">Related policies</p>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-zinc-300 underline decoration-white/20 underline-offset-4 hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      </main>
      <div className="print:hidden">
        <Footer />
      </div>
    </>
  );
}
