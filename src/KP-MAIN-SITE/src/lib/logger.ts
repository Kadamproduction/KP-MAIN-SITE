// src/lib/logger.ts
// Small structured logger so server-side failures leave a usable trail.

type Level = "debug" | "info" | "warn" | "error";

/** Keys whose values must never reach the logs. */
const SECRET_KEY = /pass|token|secret|key|auth|cookie/i;

function redact(context: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    out[key] = SECRET_KEY.test(key) ? "[redacted]" : value;
  }
  return out;
}

function emit(level: Level, message: string, context?: Record<string, unknown>) {
  const payload = { level, message, time: new Date().toISOString(), ...(context ? redact(context) : {}) };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => emit("debug", message, context),
  info: (message: string, context?: Record<string, unknown>) => emit("info", message, context),
  warn: (message: string, context?: Record<string, unknown>) => emit("warn", message, context),
  error: (message: string, context?: Record<string, unknown>) => emit("error", message, context),
};
