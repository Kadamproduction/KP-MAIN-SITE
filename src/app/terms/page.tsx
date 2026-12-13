import type { Metadata } from "next";
import LegalShell, { type LegalSection } from "@/components/legal/LegalShell";
import { BUSINESS } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms and Booking Terms | Kadam Production",
  description:
    "Terms for using the Kadam Production website and app, and the booking terms that apply to event production services.",
};

const sections: LegalSection[] = [
  {
    id: "these-terms",
    title: "These terms",
    body: (
      <p>
        These terms apply when you use www.kadamproduction.in, when you request a quote, and when
        you book Kadam Production for an event. They also apply to the operations app at
        app.kadamproduction.in. By using the site or confirming a booking, you accept them. If you
        do not accept them, do not book or use the app.
      </p>
    ),
  },
  {
    id: "eligibility",
    title: "Who can book",
    body: (
      <p>
        You must be at least 18 years old and able to enter a contract. If you book for a company,
        society or venue, you confirm you are authorised to act for it.
      </p>
    ),
  },
  {
    id: "quotes",
    title: "Quotes and booking confirmation",
    body: (
      <>
        <p>
          A quote is an offer for the scope, date and price written in it. It is valid for the
          period stated in the quote. If no period is stated, it is valid for 7 days.
        </p>
        <p>
          A booking is confirmed only when we accept it in writing and receive the advance stated
          in the quote or invoice. A WhatsApp message, call or website enquiry is not a confirmed
          booking by itself.
        </p>
        <p>
          The confirmed scope is the scope in the accepted quote. Anything added later is a change
          and may change the price and availability.
        </p>
      </>
    ),
  },
  {
    id: "prices",
    title: "Prices, taxes and charges",
    body: (
      <>
        <p>
          Prices are in Indian Rupees. GST is charged at the rate shown on your invoice. The
          invoice shows the taxable value, the GST amount and the total.
        </p>
        <p>
          The quote states what is included: equipment, crew, transport, setup and event hours.
          Anything not listed is not included. Travel outside the stated area, venue charges,
          power, generator fuel, permissions, accommodation and parking are the customer{'"'}s
          responsibility unless the quote says otherwise.
        </p>
      </>
    ),
  },
  {
    id: "payment",
    title: "Payment",
    body: (
      <p>
        The advance and the balance due date are stated in the quote or invoice. The balance must
        be paid before the setup starts unless we agree otherwise in writing. We may pause or
        cancel a booking if an overdue amount is not paid, after telling you.
      </p>
    ),
  },
  {
    id: "service-and-duties",
    title: "What we provide, and what you provide",
    body: (
      <>
        <p>We provide the equipment, crew and production services listed in the confirmed quote.</p>
        <p>You provide, at your cost and in good time:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>safe access to the venue for setup and removal;</li>
          <li>a level, stable area for stages, truss and equipment;</li>
          <li>the power supply stated in the quote, with earthing and backup where required;</li>
          <li>venue permissions, noise limits and society or municipal approvals;</li>
          <li>a safe working environment for our crew, including security where needed.</li>
        </ul>
        <p>
          If the venue or power is not ready when our crew arrives, setup time may be lost. We will
          tell you and may charge for the waiting time or a return visit.
        </p>
      </>
    ),
  },
  {
    id: "setup-overtime",
    title: "Setup, event end and overtime",
    body: (
      <p>
        Setup start and setup end are shown on your order and invoice. Event hours are the hours
        stated in the quote. If the event runs beyond those hours, overtime is charged at the rate
        in the quote, subject to crew and safety limits. We may stop a performance if continuing
        would be unsafe or would break a noise or venue rule.
      </p>
    ),
  },
  {
    id: "equipment",
    title: "Equipment, safety and damage",
    body: (
      <p>
        Our equipment remains our property. You are responsible for loss or damage caused by you,
        your guests or your contractors, other than fair wear and tear. We may charge the repair or
        replacement cost, supported by a bill or estimate. Do not move, climb on or operate our
        equipment without our crew.
      </p>
    ),
  },
  {
    id: "licensing",
    title: "Music, performance and venue licences",
    body: (
      <p>
        The venue and the event organiser are responsible for music licences, performance licences,
        noise permissions and any other permission the event needs. We operate the equipment and
        play the playlist you approve. We do not grant music rights and are not the licensor.
      </p>
    ),
  },
  {
    id: "media-ip",
    title: "Photos, videos and intellectual property",
    body: (
      <p>
        We may photograph or film an event for our portfolio only with the customer{'"'}s or
        venue{'"'}s agreement. We do not publish customer names or faces without permission. Our
        designs, playlists, drawings and media remain ours. You may not copy or reuse them for
        another event without written permission. See the Privacy Policy for takedown requests.
      </p>
    ),
  },
  {
    id: "cancellation",
    title: "Cancellation and rescheduling",
    body: (
      <p>
        Cancellation, rescheduling and refunds are governed by our{" "}
        <a className="underline decoration-white/25 underline-offset-4" href="/refund">
          Refund and Cancellation Policy
        </a>
        , which forms part of these terms.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Liability",
    body: (
      <>
        <p>
          We take reasonable care in providing our services. To the extent the law allows, our
          total liability for a claim about a booking is limited to the amount you paid us for the
          affected service.
        </p>
        <p>
          Nothing in these terms limits liability for death or personal injury caused by our
          negligence, for fraud, or for any right you have under the Consumer Protection Act, 2019
          or other law that cannot be excluded.
        </p>
        <p>
          We are not liable for delays or losses caused by the venue, power failure, weather,
          government restrictions, or other events outside our reasonable control.
        </p>
      </>
    ),
  },
  {
    id: "force-majeure",
    title: "Force majeure",
    body: (
      <p>
        If an event outside our reasonable control makes performance impossible or unsafe — such
        as a natural disaster, epidemic, government order, curfew, or a venue closure — we will
        tell you promptly. We will offer a new date or a refund under the Refund Policy. Neither
        side is liable for the failure while that event continues.
      </p>
    ),
  },
  {
    id: "app-terms",
    title: "Operations app terms",
    body: (
      <>
        <p>
          Access to the app is limited to authorised staff and administrators. Keep your login
          details private. Do not share your account, attempt to access another person{'"'}s
          account, or use the app to harm the business or another person.
        </p>
        <p>
          We may suspend or end app access if these terms are broken, if a role changes, or when
          employment ends. Data in the app is business data. Do not copy it for personal use.
        </p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and jurisdiction",
    body: (
      <p>
        These terms are governed by the laws of India. Courts at {BUSINESS.jurisdiction} have
        jurisdiction, subject to any right you have to file a consumer complaint where you live.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about these terms: {BUSINESS.email}. Phones: {BUSINESS.phone1},{" "}
        {BUSINESS.phone2}. Address: {BUSINESS.address}.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms and Booking Terms"
      intro="These terms cover use of our website and app, and the booking terms for event production services. Read them before you confirm a booking."
      sections={sections}
    />
  );
}
