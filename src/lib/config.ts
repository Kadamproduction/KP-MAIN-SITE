// src/lib/config.ts
// Single source of truth for environment configuration.
// Prefer importing from here over reading process.env directly.

const raw = (key: string): string => (process.env[key] ?? "").trim();

export const config = {
  env: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",

  admin: {
    /** HMAC secret for signed admin session cookies. */
    secret: raw("ADMIN_AUTH_SECRET"),
    /** Dedicated key for secrets stored in database.json (falls back to the session secret). */
    dbSecret: raw("DB_ENCRYPTION_KEY"),
    /** Optional one-time bootstrap hash for a brand new database. */
    initialPasswordHash: raw("ADMIN_INITIAL_PASSWORD_HASH"),
  },

  r2: {
    // Accept both the current R2_* names and the older names this Vercel
    // project was first configured with, so a deploy never loses storage
    // access because of a variable renamed in code only.
    accountId:
      raw("R2_ACCOUNT_ID") ||
      raw("ACCOUNTID") ||
      raw("S3APIENDPOINT").replace(/^https?:\/\//, "").replace(/\.r2\.cloudflarestorage\.com.*$/, ""),
    accessKeyId: raw("R2_ACCESS_KEY_ID") || raw("ACCESSKEYID"),
    secretAccessKey: raw("R2_SECRET_ACCESS_KEY") || raw("SECRETACCESSKEY"),
    bucket: raw("R2_BUCKET_NAME") || "kadam-assets",
    /** Branded public host for bucket objects, no trailing slash. */
    publicUrl: (raw("R2_PUBLIC_URL") || "https://assets.kadamproduction.in").replace(/\/+$/, ""),
  },
} as const;

/** Names of required variables that are missing or empty. */
export function missingConfig(): string[] {
  const required: Array<[string, string]> = [
    ["R2_ACCOUNT_ID", config.r2.accountId],
    ["R2_ACCESS_KEY_ID", config.r2.accessKeyId],
    ["R2_SECRET_ACCESS_KEY", config.r2.secretAccessKey],
  ];
  return required.filter(([, value]) => !value).map(([name]) => name);
}

/**
 * Fails fast at call time — never at import time, so a build without runtime
 * secrets still compiles.
 */
export function assertConfig(): void {
  const missing = missingConfig();
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
}
