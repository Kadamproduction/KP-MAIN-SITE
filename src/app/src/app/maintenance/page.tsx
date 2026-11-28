// Account suspension notice — infrastructure-notice format.
// Shown on every route while SUSPENDED is true in src/middleware.ts.
// Standalone page: no dashboard shell, no database access.
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Account Suspended — This account has been suspended",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const REFERENCE = "SRV-2026-0920-KP01";

const services: { name: string; detail: string; meta: string }[] = [
  { name: "Application hosting", detail: "Next.js app · compute & edge delivery", meta: "ap-south-1 · Mumbai, India · BOM-1" },
  { name: "Database", detail: "Primary data store, replicas & backups", meta: "Mumbai, India · AP-SOUTH-1" },
  { name: "DNS & TLS", detail: "Domain name resolution & certificates", meta: "Global edge network · BOM-1" },
];

const details: [string, string][] = [
  ["Reference", REFERENCE],
  ["Suspended on", "20 September 2026"],
  ["Retry window", "every 24 hours"],
];

export default function MaintenancePage() {
  return (
    <main className="min-h-screen bg-[#ffffff] text-slate-900 antialiased">
      <style>{":root,html.dark body{color-scheme:light}"}</style>

      <section className="w-full bg-[#204040] px-6 py-11 sm:px-10 sm:py-14 lg:py-16">
        <div className="mx-auto w-full max-w-5xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60 sm:text-xs">
            Service suspended
          </p>
          <h1 className="mt-4 text-[1.65rem] font-bold leading-[1.15] tracking-[-0.01em] text-white sm:mt-5 sm:text-[2.15rem] lg:text-[2.75rem]">
            This website is temporarily unavailable
          </h1>
          <p className="mt-4 max-w-3xl text-[0.95rem] leading-relaxed text-white/80 sm:mt-5 sm:text-[1.0625rem]">
            This account has been suspended. Hosting for this domain was stopped because the subscription
            payment could not be collected, and service is restored automatically once the outstanding
            balance clears. Nothing on the account is lost while it is on hold.
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-10 sm:py-14">
        <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 sm:text-[11px]">
          Suspended services
        </h2>

        <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
          {services.map((s) => (
            <div key={s.name} className="grid gap-1.5 py-5 sm:grid-cols-3 sm:items-baseline sm:gap-6">
              <div className="min-w-0">
                <p className="text-[1.0625rem] font-bold tracking-tight text-slate-900 sm:text-lg">{s.name}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{s.detail}</p>
              </div>
              <p className="min-w-0 font-mono text-xs text-slate-500 sm:text-[0.8125rem]">{s.meta}</p>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#b3261e] sm:text-right sm:text-xs">
                Payment due
              </p>
            </div>
          ))}
        </div>

        <dl className="mt-10 grid grid-cols-1 gap-x-10 gap-y-7 sm:grid-cols-3 sm:gap-y-0">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 sm:text-[11px]">
                {label}
              </dt>
              <dd className="mt-2 font-mono text-sm font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-11 max-w-3xl border-t border-slate-200 pt-6 text-[0.8125rem] leading-relaxed text-slate-500 sm:text-sm">
          This is an automated infrastructure notice issued by the hosting platform. There is no action
          available from this page. The site recovers on its own as soon as the payment clears.
        </p>
      </div>
    </main>
  );
}
