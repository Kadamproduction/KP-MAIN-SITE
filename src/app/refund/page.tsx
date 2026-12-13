import type { Metadata } from "next";
import LegalShell, { type LegalSection } from "@/components/legal/LegalShell";
import { BUSINESS } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy | Kadam Production",
  description:
    "How cancellation, rescheduling and refunds work for Kadam Production bookings, including timelines, deductions and how to raise a complaint.",
};

const sections: LegalSection[] = [
  {
    id: "scope",
    title: "What this policy covers",
    body: (
      <p>
        This policy applies to bookings of DJ, sound, lighting, stage and event production services
        from Kadam Production. It explains what happens if you cancel, if we cancel, if you change
        the date, or if a service is only partly delivered. It forms part of our{" "}
        <a className="underline decoration-white/25 underline-offset-4" href="/terms">
          Terms and Booking Terms
        </a>
        .
      </p>
    ),
  },
  {
    id: "customer-cancellation",
    title: "If you cancel",
    body: (
      <>
        <p>
          Tell us in writing by email to {BUSINESS.email}. A phone call or WhatsApp message is not
          enough on its own; we will ask you to confirm in writing so the date and time are clear.
        </p>
        <p>
          We refund the amount you paid, less any cost we have already incurred and disclosed for
          your booking. Examples are transport already dispatched, crew booked for the date,
          equipment reserved from a third party, or a venue deposit paid on your behalf. We give
          you a written breakdown of any deduction with the refund.
        </p>
        <p>
          If we have not incurred any cost for your booking, you receive a full refund of the
          amount paid. We do not apply a hidden percentage penalty. Any non-refundable amount is
          shown in your quote or invoice before you pay it.
        </p>
      </>
    ),
  },
  {
    id: "our-cancellation",
    title: "If we cancel",
    body: (
      <p>
        If we cancel for a reason within our control, you may choose a full refund of the amount
        paid for the cancelled service or a new date, subject to availability. If we can only
        deliver part of the service, we refund the part not delivered.
      </p>
    ),
  },
  {
    id: "rescheduling",
    title: "Changing the date",
    body: (
      <p>
        Ask us as early as you can. We check availability for the new date and tell you any change
        in cost before you confirm. If the new date costs more, you pay the difference. If it costs
        less, we refund the difference. Costs already incurred for the original date may be
        charged, and we will show them to you first.
      </p>
    ),
  },
  {
    id: "partial",
    title: "Partial service, venue problems and no-show",
    body: (
      <>
        <p>
          If we cannot provide a booked service because of our fault, we refund the value of that
          part. If the event is cut short or cannot start because of the venue, power, weather,
          permissions, or a decision by you or your guests, the service is treated as delivered for
          the booked hours and no refund is due for that time.
        </p>
        <p>
          If our crew cannot access the venue at the agreed time, we wait for a reasonable period.
          Waiting time and a return visit may be charged at the rate in your quote.
        </p>
      </>
    ),
  },
  {
    id: "calculation",
    title: "How the refund is calculated",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Start with the amount you paid for the affected service.</li>
        <li>Subtract only costs already incurred and disclosed, with a written breakdown.</li>
        <li>Adjust GST as tax law requires and issue a credit note where needed.</li>
        <li>Refund the balance. We do not deduct an amount that was not disclosed before payment.</li>
      </ul>
    ),
  },
  {
    id: "method",
    title: "Refund method and timeline",
    body: (
      <p>
        We refund to the original payment method where possible. If that is not possible, we ask
        you for a bank account in your own name and refund there. We approve a refund within 7 days
        of agreeing the amount and pay it within 10 working days after approval. Your bank may take
        a few more days to show the credit.
      </p>
    ),
  },
  {
    id: "taxes",
    title: "Taxes",
    body: (
      <p>
        Refunds follow GST law. Where GST was charged, we issue a credit note and adjust the tax.
        The refund amount and the tax adjustment are shown in the credit note.
      </p>
    ),
  },
  {
    id: "complaints",
    title: "Complaints and escalation",
    body: (
      <>
        <p>
          Email {BUSINESS.email} with your order number and what went wrong. We acknowledge within
          7 days and aim to resolve within 30 days. Phones: {BUSINESS.phone1}, {BUSINESS.phone2}.
          Address: {BUSINESS.address}.
        </p>
        <p>
          If you are not satisfied, you can use the consumer complaint route under the Consumer
          Protection Act, 2019, including the National Consumer Helpline or the consumer commission
          that has jurisdiction. Nothing in this policy takes away that right.
        </p>
      </>
    ),
  },
];

export default function RefundPage() {
  return (
    <LegalShell
      title="Refund and Cancellation Policy"
      intro="Plain-language rules for cancelling a booking, changing the date and getting a refund. Any non-refundable amount is shown before you pay."
      sections={sections}
    />
  );
}
