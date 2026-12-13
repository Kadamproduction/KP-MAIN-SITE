import type { Metadata } from "next";
import LegalShell, { type LegalSection } from "@/components/legal/LegalShell";
import { BUSINESS } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy | Kadam Production",
  description:
    "How Kadam Production collects, uses, stores and protects personal data on its website, booking process and operations app, and how to exercise your rights.",
};

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          Kadam Production ({'"'}we{'"'}, {'"'}us{'"'}, {'"'}our{'"'}) provides DJ, sound, lighting,
          stage and event production services. We operate the website at{" "}
          <strong>www.kadamproduction.in</strong> and the operations app at{" "}
          <strong>app.kadamproduction.in</strong>.
        </p>
        <p>
          For personal data covered by this policy, Kadam Production is the Data Fiduciary. Our
          contact for privacy, data requests and grievances is{" "}
          <a className="underline decoration-white/25 underline-offset-4" href={`mailto:${BUSINESS.email}`}>
            {BUSINESS.email}
          </a>
          . Business address: {BUSINESS.address}. Phones: {BUSINESS.phone1}, {BUSINESS.phone2}.
        </p>
      </>
    ),
  },
  {
    id: "scope",
    title: "Scope",
    body: (
      <>
        <p>This policy covers four groups of people:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Website visitors and people who enquire about an event.</li>
          <li>Customers who book our services.</li>
          <li>Employees and crew who use the operations app.</li>
          <li>Administrators who manage the business and the app.</li>
        </ul>
        <p>
          It applies to this website, the operations app, email, WhatsApp and Instagram
          conversations, and paper or electronic booking records.
        </p>
      </>
    ),
  },
  {
    id: "data-we-collect",
    title: "Personal data we collect",
    body: (
      <>
        <p>We collect only what we need for the purpose at hand.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Visitors:</strong> IP address, device and browser type, pages viewed, referring
            page and server logs. These are used for security and to keep the site working.
          </li>
          <li>
            <strong>Enquiries:</strong> name, phone number, email address, event type, event date,
            venue, guest count, budget and your message. If you contact us on WhatsApp or
            Instagram, we receive the details you choose to send there.
          </li>
          <li>
            <strong>Customers:</strong> billing name, address, GST details if you give them, order
            and event details, inventory assigned, payment status, invoices and credit notes.
          </li>
          <li>
            <strong>Employees and crew:</strong> name, email, phone, role, team, order assignments,
            task status and completion times, login and session data, actions recorded in the
            audit log, device and browser type, and IP address.
          </li>
          <li>
            <strong>Administrators:</strong> name, email, password hash, Microsoft account identity
            when Microsoft sign-in is enabled, passkey public keys, sessions and audit actions.
          </li>
          <li>
            <strong>Authentication data:</strong> one-time codes (OTP) sent by email, which expire
            quickly, and passkey public keys. Biometric data used for a passkey stays on your
            device and is never sent to us.
          </li>
        </ul>
        <p>
          We do not ask for and do not want sensitive personal data such as health records,
          biometric identifiers, caste, religious belief or financial account passwords.
        </p>
      </>
    ),
  },
  {
    id: "how-we-collect",
    title: "How we collect it",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>When you call, email, message us on WhatsApp or Instagram, or use a contact link.</li>
        <li>When you request a quote or confirm a booking.</li>
        <li>When we raise an invoice or record a payment.</li>
        <li>When you sign in to the operations app or use it during work.</li>
        <li>Automatically, through server logs and the small amount of storage described in our Cookie Policy.</li>
      </ul>
    ),
  },
  {
    id: "why-and-basis",
    title: "Why we use it, and our lawful basis",
    body: (
      <>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>To answer enquiries and prepare quotes</strong> — at your request, before a
            contract.
          </li>
          <li>
            <strong>To provide booked services</strong> — performance of our contract with you,
            including scheduling, crew, inventory, setup and invoicing.
          </li>
          <li>
            <strong>To run payroll and manage staff</strong> — employment and legitimate
            operational needs.
          </li>
          <li>
            <strong>To keep records and meet tax law</strong> — legal obligation. Invoices and
            financial records are kept for the period tax law requires.
          </li>
          <li>
            <strong>To secure our systems</strong> — legitimate use: authentication, access
            control, audit logs, fraud and abuse prevention.
          </li>
          <li>
            <strong>To send offers and updates</strong> — only with your separate, optional
            consent. You can withdraw it at any time.
          </li>
        </ul>
        <p>
          We do not sell personal data. We do not use it for automated decisions that produce
          legal or similarly significant effects.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and similar storage",
    body: (
      <p>
        We use a small number of necessary cookies and browser storage items. We do not use
        advertising pixels or analytics trackers. The Google Map on the Contact page is external
        content and loads only after you allow it. Full details, including names and durations,
        are in our{" "}
        <a className="underline decoration-white/25 underline-offset-4" href="/cookies">
          Cookie Policy
        </a>
        .
      </p>
    ),
  },
  {
    id: "processors",
    title: "Service providers and third parties",
    body: (
      <>
        <p>We use the following providers to run the website and app:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Vercel</strong> — website and app hosting.</li>
          <li><strong>Cloudflare R2</strong> — storage of photos, videos and site content.</li>
          <li><strong>Turso</strong> — the operations database.</li>
          <li><strong>Brevo</strong> — sending email, including one-time codes.</li>
          <li><strong>Microsoft</strong> — optional administrator sign-in, when enabled.</li>
          <li><strong>Apple and Google</strong> — passkey support on your own device.</li>
          <li><strong>Google Maps</strong> — the map on the Contact page, only after you allow external content.</li>
        </ul>
        <p>
          WhatsApp and Instagram are separate services. When you open them from our site, their own
          privacy policies apply. We do not control their processing.
        </p>
        <p>
          Providers act on our instructions under their service terms. We do not share personal
          data with anyone else except where law requires it or you ask us to.
        </p>
      </>
    ),
  },
  {
    id: "cross-border",
    title: "Processing outside India",
    body: (
      <p>
        Our hosting, storage, database and email providers may process data on servers outside
        India. We rely on their contractual safeguards and standard security terms. Where Indian
        law restricts transfers to specific countries, we will follow those restrictions when they
        apply.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    body: (
      <>
        <ul className="list-disc space-y-1 pl-5">
          <li>Enquiries that do not become bookings: up to 24 months.</li>
          <li>Customer, order and invoice records: 8 years, as tax law requires.</li>
          <li>Employee records: during employment and 3 years after it ends.</li>
          <li>Audit and security logs: 12 months.</li>
          <li>One-time codes: minutes, then deleted or expired.</li>
          <li>Sign-in sessions: up to 30 days, or until you sign out.</li>
          <li>Backups: up to 30 days on a rolling basis.</li>
          <li>Cookie consent record: 12 months, then we ask again.</li>
        </ul>
        <p>
          When a purpose ends and no law requires us to keep the data, we delete it or make it
          anonymous.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect data",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Encrypted connections (HTTPS) for the website and app.</li>
        <li>Passwords stored as one-way hashes, never as plain text.</li>
        <li>Session cookies marked HttpOnly and restricted to the site.</li>
        <li>Role checks on the server, not only hidden buttons.</li>
        <li>Access limited to people who need it for their work.</li>
        <li>Audit logs of important actions.</li>
        <li>Bank and payment details masked in the app.</li>
        <li>Rate limits and lockouts to slow down password guessing.</li>
      </ul>
    ),
  },
  {
    id: "breach",
    title: "If something goes wrong",
    body: (
      <p>
        If a personal data breach affects you, we will tell you without undue delay and tell you
        what happened, what data was involved, what we are doing and what you can do. We will also
        notify the Data Protection Board of India as required by law. You can report a suspected
        breach to {BUSINESS.email}.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights and how to use them",
    body: (
      <>
        <p>You can ask us to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>confirm what personal data we hold about you and give you a copy;</li>
          <li>correct data that is wrong or out of date;</li>
          <li>erase data when we no longer need it and no law requires us to keep it;</li>
          <li>withdraw consent you gave earlier;</li>
          <li>nominate a person to exercise your rights if you die or become incapacitated;</li>
          <li>answer a grievance about how we handled your data.</li>
        </ul>
        <p>
          Email {BUSINESS.email} with the subject {'"'}Data request{'"'}. We may ask for proof of
          identity so we do not disclose data to the wrong person. We acknowledge requests within
          7 days and aim to resolve them within 30 days. If we cannot, we will tell you why and
          when to expect an answer.
        </p>
        <p>
          Withdrawing consent stops future processing that relied on it. It does not undo lawful
          processing that already happened, and it does not affect records we must keep by law.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        Our services are for adults. We do not knowingly collect personal data of children under
        18 without verifiable guardian consent. If you believe a child gave us data, email us and
        we will delete it.
      </p>
    ),
  },
  {
    id: "marketing",
    title: "Marketing and opt-out",
    body: (
      <p>
        We send offers only if you opt in separately. Booking or enquiry consent is never bundled
        with marketing consent. You can opt out by replying STOP to a WhatsApp message, using the
        unsubscribe link in an email, or emailing {BUSINESS.email}. We stop marketing messages
        within 7 days.
      </p>
    ),
  },
  {
    id: "media",
    title: "Photos, videos and testimonials",
    body: (
      <p>
        We may photograph or film events for our portfolio only where the customer or venue has
        agreed. We do not publish a customer{'"'}s name, face or event details without permission.
        If you appear in our media and want it removed, email {BUSINESS.email} with the link or a
        description. We will remove it within 7 days unless law requires us to keep it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy. The effective date and version at the top always show the
        current text. For a material change, we will post a clear notice on the website and in the
        app before it takes effect.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact and grievance",
    body: (
      <>
        <p>
          Privacy and grievance contact: {BUSINESS.email}. Phones: {BUSINESS.phone1},{" "}
          {BUSINESS.phone2}. Address: {BUSINESS.address}.
        </p>
        <p>
          If you are not satisfied with our answer, you can complain to the Data Protection Board
          of India once it is operational under the Digital Personal Data Protection Act, 2023 and
          its Rules.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      intro="This policy explains what personal data Kadam Production collects on our website, booking process and operations app, why we collect it, how long we keep it and how you can exercise your rights."
      sections={sections}
    />
  );
}
