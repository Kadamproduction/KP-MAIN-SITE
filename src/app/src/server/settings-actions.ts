// src/server/settings-actions.ts
"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto-secret";

async function upsertSetting(key: string, value: string) {
  await db
    .insert(schema.settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
}

const MAX_BYTES = 300_000;
const ALLOWED_LOGO_PREFIXES = ["data:image/png", "data:image/jpeg", "data:image/jpg", "data:image/webp"];

export async function setLogo(dataUrl: string) {
  const user = await requireAdmin();
  if (!user) throw new Error("Unauthorized");
  if (!ALLOWED_LOGO_PREFIXES.some((p) => dataUrl.startsWith(p))) {
    throw new Error("Only PNG, JPEG, or WebP images are allowed.");
  }
  if (dataUrl.length > MAX_BYTES) throw new Error("Logo too large. Please use an image under ~220KB.");
  await upsertSetting("logo_url", dataUrl);
  revalidatePath("/", "layout");
}

export async function removeLogo() {
  const user = await requireAdmin();
  if (!user) throw new Error("Unauthorized");
  await db.delete(schema.settings).where(eq(schema.settings.key, "logo_url"));
  revalidatePath("/", "layout");
}

export async function setScanEnabled(enabled: boolean) {
  const user = await requireAdmin();
  if (!user) throw new Error("Unauthorized");
  await upsertSetting("scan_enabled", enabled ? "true" : "false");
  revalidatePath("/", "layout");
}

/**
 * Server Actions must not throw for expected failures: in a production build
 * Next.js replaces a thrown action error with a generic "Server Components
 * render" message, which hides the real cause from the admin.
 */
export type ActionResult = { ok: true } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Turn nodemailer/SMTP failures into something an admin can act on. */
function describeSmtpError(err: unknown): string {
  const e = err as { message?: string; code?: string; response?: string } | null;
  const code = e?.code ?? "";
  const message = e?.message ?? "Unknown SMTP error";

  if (code === "EAUTH" || /invalid login|authentication|535|534/i.test(message)) {
    return "SMTP login was rejected. Brevo's SMTP username is the generated login (like a1234567@smtp-brevo.com), not your account email — and the password is the SMTP key shown next to it.";
  }
  if (code === "EENVELOPE") {
    return `The From address was rejected by the mail server. Add and verify it as a sender in Brevo. (${message})`;
  }
  if (code === "ECONNECTION" || code === "ETIMEDOUT" || code === "ESOCKET" || code === "EDNS") {
    return `Could not reach the SMTP server. Check the host and use port 587 (STARTTLS) or 465 (SSL). (${message})`;
  }
  return message;
}

export async function saveSmtpSettings(input: {
  host: string;
  port: string;
  user: string;
  pass: string;
  from: string;
}): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return { ok: false, error: "Unauthorized" };
    if (!input.host.trim() || !input.port.trim() || !input.user.trim()) {
      return { ok: false, error: "SMTP host, port and username are required." };
    }
    if (!EMAIL_RE.test(input.from.trim())) {
      return { ok: false, error: "Enter a valid From email address." };
    }
    await upsertSetting("smtp_host", input.host.trim());
    await upsertSetting("smtp_port", input.port.trim());
    await upsertSetting("smtp_user", input.user.trim());
    await upsertSetting("smtp_from", input.from.trim());
    // Empty password means "keep existing" — never overwrite with blank.
    if (input.pass && input.pass.trim() && input.pass !== "********") {
      await upsertSetting("smtp_pass", encryptSecret(input.pass.trim()));
    }
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error)?.message ?? "Could not save SMTP settings." };
  }
}

export async function saveGstSettings(input: { number: string; percentage: number }): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return { ok: false, error: "Unauthorized" };
    await upsertSetting("gst_number", input.number.trim());
    await upsertSetting("gst_percentage", String(input.percentage));
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error)?.message ?? "Could not save GST settings." };
  }
}

export async function testSmtpSettings(toEmail?: string): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return { ok: false, error: "Unauthorized" };

    const target = (toEmail || admin.email).trim().toLowerCase();
    if (!EMAIL_RE.test(target)) return { ok: false, error: "Enter a valid email address to send the test to." };

    const { sendEmail } = await import("@/lib/email");
    await sendEmail({
      to: target,
      subject: "Kadam Production — SMTP Test",
      html: "<p>SMTP is working correctly.</p>",
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: describeSmtpError(err) };
  }
}
