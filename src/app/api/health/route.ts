import { NextResponse } from "next/server";
import { vercelDb } from "@/utils/vercelDb";

export const dynamic = "force-dynamic";

/** Temporary diagnostic: reports error class only, never values. */
export async function GET() {
  try {
    const data = await vercelDb.getPublicData();
    return NextResponse.json({ ok: true, settings: Object.keys(data.settings ?? {}) });
  } catch (err: any) {
    return NextResponse.json({
      ok: false,
      name: err?.name ?? "unknown",
      code: err?.code ?? err?.$metadata?.httpStatusCode ?? null,
      message: String(err?.message ?? "").slice(0, 160),
      build: process.env.VERCEL_GIT_COMMIT_SHA || "dev",
    });
  }
}
