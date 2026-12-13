import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Temporary deployment diagnostic. It reports only whether a variable name is
 * present, never a value. Remove once the production environment is verified.
 */
export async function GET() {
  const names = [
    "R2_ACCOUNT_ID",
    "ACCOUNTID",
    "S3APIENDPOINT",
    "R2_ACCESS_KEY_ID",
    "ACCESSKEYID",
    "R2_SECRET_ACCESS_KEY",
    "SECRETACCESSKEY",
    "R2_BUCKET_NAME",
    "R2_PUBLIC_URL",
    "ADMIN_AUTH_SECRET",
    "DB_ENCRYPTION_KEY",
  ];
  const present = Object.fromEntries(names.map((name) => [name, Boolean(process.env[name])]));
  return NextResponse.json(
    {
      ok: true,
      build: process.env.VERCEL_GIT_COMMIT_SHA || "dev",
      present,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
