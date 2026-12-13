import type { Metadata } from "next";
import LegalShell, { type LegalSection } from "@/components/legal/LegalShell";
import { BUSINESS } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Cookie Policy | Kadam Production",
  description:
    "The cookies and browser storage used by the Kadam Production website and operations app, what each one does, how long it lasts and how to change your choice.",
};

const storage = [
  ["kp-consent-v1", "Stores your cookie choice and its date.", "Browser storage", "12 months", "Kadam Production", "Necessary"],
  ["admin_token", "Keeps a signed-in administrator signed in.", "Cookie, HttpOnly", "24 hours", "Kadam Production", "Necessary"],
  ["kp_session", "Keeps a signed-in staff or admin user signed in on the app.", "Cookie, HttpOnly", "30 days", "Kadam Production", "Necessary"],
  ["kp-theme", "Remembers light, dark or system theme.", "Browser storage", "Until cleared", "Kadam Production", "Functional"],
  ["kp-money-hidden", "Remembers whether amounts are masked on screen.", "Browser storage", "Until cleared", "Kadam Production", "Functional"],
  ["kp-login-email", "Remembers the email you asked us to remember on the login page.", "Browser storage", "Until cleared", "Kadam Production", "Functional"],
  ["kp-build-ok, kp-build-seen-*", "Prevents a stale page after a deploy.", "Session storage", "Until tab closes", "Kadam Production", "Necessary"],
  ["Google Maps", "Loads the map on the Contact page. Google may set its own cookies and receive your IP address.", "Third-party embed", "Set by Google", "Google", "External content"],
];

const sections: LegalSection[] = [
  {
    id: "what",
    title: "What cookies and storage are",
    body: (
      <p>
        Cookies are small files a site stores in your browser. Browser storage (localStorage and
        sessionStorage) works in a similar way but stays on your device. Some are needed for the
        site to work. Others are optional.
      </p>
    ),
  },
  {
    id: "position",
    title: "What we use",
    body: (
      <>
        <p>
          We use necessary cookies and functional browser storage only. We do not use advertising
          pixels, social media pixels, or analytics trackers. We do not build profiles of visitors.
        </p>
        <p>
          The only external content that can set third-party cookies is the Google Map on the
          Contact page. It does not load until you allow external content.
        </p>
      </>
    ),
  },
  {
    id: "list",
    title: "Cookies and storage we use",
    body: (
      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead className="bg-white/5 text-[10px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-3 py-2 font-semibold">Name</th>
              <th className="px-3 py-2 font-semibold">Purpose</th>
              <th className="px-3 py-2 font-semibold">Type</th>
              <th className="px-3 py-2 font-semibold">Duration</th>
              <th className="px-3 py-2 font-semibold">Provider</th>
              <th className="px-3 py-2 font-semibold">Category</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {storage.map((row) => (
              <tr key={row[0]} className="align-top">
                {row.map((cell, index) => (
                  <td key={index} className={`px-3 py-2 ${index === 0 ? "font-mono text-[11px] text-white" : "text-zinc-400"}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "external",
    title: "External content and links",
    body: (
      <>
        <p>
          The Contact page map is provided by Google. It loads only after you choose {'"'}Accept
          all{'"'} or press {'"'}Load Google Map{'"'}. Google then receives your IP address and may
          set cookies under its own policy.
        </p>
        <p>
          WhatsApp and Instagram links open separate services. They are not embeds, but once you
          open them their own privacy and cookie policies apply. We do not control those services.
        </p>
      </>
    ),
  },
  {
    id: "choice",
    title: "Your choice and how to change it",
    body: (
      <>
        <p>
          When you first visit, a banner lets you accept all, reject non-essential, or manage
          categories. Rejecting is as easy as accepting. Optional content stays off until you
          allow it.
        </p>
        <p>
          Change your choice any time with the {'"'}Cookie settings{'"'} link in the footer, or by
          clearing site data in your browser. We store your choice for 12 months, then ask again.
        </p>
      </>
    ),
  },
  {
    id: "browser",
    title: "Browser controls",
    body: (
      <p>
        You can block or delete cookies in your browser settings. If you block necessary cookies,
        sign-in and some features will not work. Browser {'"'}Do Not Track{'"'} signals are not
        used by us because we do not track visitors across sites.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about this policy: {BUSINESS.email}. See also our{" "}
        <a className="underline decoration-white/25 underline-offset-4" href="/privacy">
          Privacy Policy
        </a>
        .
      </p>
    ),
  },
];

export default function CookiesPage() {
  return (
    <LegalShell
      title="Cookie Policy"
      intro="What the Kadam Production website and app store in your browser, why, for how long, and how to change your choice."
      sections={sections}
    />
  );
}
