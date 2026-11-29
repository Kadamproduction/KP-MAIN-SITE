// src/features/admin/api.ts
// HTTP boundary for the admin dashboard. Components own state; this module
// owns request shape, response parsing and consistent error messages.
import type {
  AdminBootstrapData,
  AdminCredentials,
  DBImage,
  DBVideo,
  DBServiceImage,
  DBVibrant,
  DBSignatureProject,
  DBAbout,
  SiteSettings,
} from "./types";

async function parseError(response: Response, fallback: string): Promise<never> {
  const data = await response.json().catch(() => ({}));
  throw new Error(typeof data?.error === "string" && data.error ? data.error : fallback);
}

async function postJson<T>(url: string, body: unknown, fallback: string): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) return parseError(response, fallback);
  return (await response.json()) as T;
}

export async function fetchAdminData(): Promise<AdminBootstrapData> {
  const response = await fetch(`/api/public/data?t=${Date.now()}`);
  if (!response.ok) return parseError(response, "Failed to load database.");
  return (await response.json()) as AdminBootstrapData;
}

export async function fetchAdminCredentials(token: string): Promise<AdminCredentials | null> {
  const response = await fetch("/api/admin/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) return null;
  return (await response.json()) as AdminCredentials;
}

export async function sendTestEmail(input: {
  testEmail: string;
  smtp_host?: string;
  smtp_port?: string;
  smtp_user?: string;
  smtp_pass?: string;
  from_email?: string;
}): Promise<string> {
  const data = await postJson<{ message?: string }>("/api/admin/test-smtp", input, "Failed to send test email.");
  return data.message || "Test email sent successfully!";
}

export async function uploadToR2(file: File): Promise<string> {
  const filename = encodeURIComponent(file.name.replace(/\s+/g, "_"));
  const response = await fetch(`/api/upload?filename=${filename}`, { method: "POST", body: file });
  if (!response.ok) return parseError(response, "Cloudflare R2 upload failed.");
  const data = (await response.json()) as { url?: string };
  if (!data.url) throw new Error("Upload completed but no file URL was returned.");
  return data.url;
}

export type SaveAdminPayload = {
  token: string;
  settings: SiteSettings;
  images: DBImage[];
  videos: DBVideo[];
  serviceImages: DBServiceImage[];
  vibrants: DBVibrant[];
  signatures: DBSignatureProject[];
  about: DBAbout;
  adminCredentials: {
    username: string;
    passwordHash: string;
    resetCount: number;
    recoveryKey: string;
    resetPeriodStart: number | null;
  };
  deletedUrls: string[];
};

export async function saveAdminData(payload: SaveAdminPayload): Promise<void> {
  await postJson("/api/admin/save", payload, "Failed to save admin configurations.");
}

export async function sendCredentialsOtp(): Promise<string> {
  const data = await postJson<{ message?: string }>("/api/admin/send-otp", {}, "Failed to send OTP email.");
  return data.message || "6-digit OTP sent to your registered email!";
}

export async function changeAdminCredentials(input: {
  token: string;
  otp: string;
  newUsername: string;
  newPassword: string;
}): Promise<void> {
  await postJson("/api/admin/change-credentials", input, "Failed to update credentials.");
}
