// src/lib/api.ts
// Shared response + failure handling for route handlers.
//
// Routes keep their own expected-error returns, but unexpected throws go
// through handleRoute so they are logged once and never leak internals.
import { NextResponse } from "next/server";
import { logger } from "./logger";
import { toUserMessage } from "./errors";

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonError(error: string, status = 400): NextResponse {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function handleRoute(name: string, fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    logger.error(`api route failed: ${name}`, { error: toUserMessage(err) });
    return jsonError("Unexpected server error. Please try again.", 500);
  }
}
