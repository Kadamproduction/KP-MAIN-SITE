// Shared legal facts and links for the public site.
// Only verified business details are published here. Entity type, GSTIN, PIN
// code and a named grievance officer are owner-confirmation items and are
// intentionally absent until the owner supplies them.

export const LEGAL_VERSION = "1.0";
export const LEGAL_EFFECTIVE = "13 December 2026";

export const BUSINESS = {
  name: "Kadam Production",
  email: "kadamproductionweb@gmail.com",
  phone1: "+91 95373 30003",
  phone2: "+91 88666 55651",
  address: "Gaurav Path Road, Palanpur, Surat, Gujarat, India",
  jurisdiction: "Surat, Gujarat, India",
} as const;

export const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Booking Terms" },
  { href: "/refund", label: "Refund & Cancellation" },
  { href: "/cookies", label: "Cookie Policy" },
] as const;

/** localStorage key for the consent record. Versioned so a policy change re-asks. */
export const CONSENT_KEY = "kp-consent-v1";
export const CONSENT_VERSION = "2026-12-13";
export const CONSENT_EVENT = "kp-consent-change";
export const OPEN_SETTINGS_EVENT = "kp-open-cookie-settings";

export type ConsentRecord = {
  version: string;
  timestamp: string;
  necessary: true;
  external: boolean;
};

export function readConsent(): ConsentRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentRecord;
    if (parsed?.version !== CONSENT_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveConsent(external: boolean): ConsentRecord {
  const record: ConsentRecord = {
    version: CONSENT_VERSION,
    timestamp: new Date().toISOString(),
    necessary: true,
    external,
  };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    // Storage can be blocked. The choice still applies to this page view.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: record }));
  return record;
}
