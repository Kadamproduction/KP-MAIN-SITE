// src/lib/errors.ts
// Typed results for API routes and server helpers.
//
// Route handlers and Server Actions should return expected failures rather
// than throw: a thrown error in a production build is replaced with a generic
// message, which hides the real cause from the admin.

export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string; status?: number };

export function ok(): { ok: true };
export function ok<T>(data: T): { ok: true; data: T };
export function ok<T>(data?: T) {
  return data === undefined ? ({ ok: true } as const) : ({ ok: true, data } as const);
}

export function fail(error: string, status = 400): { ok: false; error: string; status: number } {
  return { ok: false, error, status };
}

/** Safe, user-facing text for an unknown thrown value. */
export function toUserMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err.trim();
  return fallback;
}
