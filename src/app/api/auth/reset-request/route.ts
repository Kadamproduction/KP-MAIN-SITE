import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { vercelDb } from '@/utils/vercelDb';
import { hashPassword } from '@/utils/crypto';
import { assertSafeSmtpEndpoint, isValidEmail } from '@/lib/smtpSafety';
import { handleRoute } from '@/lib/api';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const OTP_COOLDOWN_MS = 60 * 1000;
const attempts = new Map<string, { count: number; resetAt: number }>();

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS;
}

function genericSuccess() {
  return NextResponse.json(
    {
      success: true,
      message: 'If the account exists, a 6-digit verification code has been sent to the registered email address.',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

async function handlePost(request: Request) {
  const startTime = Date.now();
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many reset requests. Please wait and try again.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const body = await request.json().catch(() => ({}));
  const inputEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

  const [settings, credentials] = await Promise.all([
    vercelDb.getSettings(),
    vercelDb.getCredentials(),
  ]);

  const match =
    Boolean(inputEmail) &&
    [settings.email, settings.from_email, credentials.username]
      .filter(Boolean)
      .some((value) => String(value).trim().toLowerCase() === inputEmail);

  // Always do comparable work so the response does not reveal whether the
  // address belongs to the admin account.
  const dummyOtp = crypto.randomInt(100000, 1000000).toString();
  hashPassword(dummyOtp);

  if (match) {
    const recipientEmail = settings.from_email || settings.email;
    const coolingDown =
      credentials.lastOtpSentAt &&
      Date.now() - credentials.lastOtpSentAt < OTP_COOLDOWN_MS;

    if (!coolingDown && isValidEmail(recipientEmail) && settings.smtp_user && settings.smtp_pass) {
      let endpoint: { host: string; port: number } | null = null;
      try {
        endpoint = await assertSafeSmtpEndpoint(
          settings.smtp_host || 'smtp-relay.brevo.com',
          settings.smtp_port || '587'
        );
      } catch {
        endpoint = null;
      }

      if (endpoint) {
        const otp = crypto.randomInt(100000, 1000000).toString();
        credentials.otpCode = hashPassword(otp);
        credentials.otpExpiry = Date.now() + 10 * 60 * 1000;
        credentials.otpAttempts = 0;
        credentials.lastOtpSentAt = Date.now();
        await vercelDb.setCredentials(credentials);

        try {
          const transporter = nodemailer.createTransport({
            host: endpoint.host,
            port: endpoint.port,
            secure: endpoint.port === 465,
            auth: { user: settings.smtp_user, pass: settings.smtp_pass },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000,
          });
          await transporter.sendMail({
            from: `Kadam Production Admin Security <${recipientEmail}>`,
            to: recipientEmail,
            subject: 'Admin password reset code',
            text: `Your admin password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
            html: `
              <div style="font-family: Arial, sans-serif; padding: 25px; background-color: #0d0f19; color: #ffffff; border-radius: 16px; max-width: 500px; margin: 0 auto;">
                <h2 style="color: #8b5cf6; margin-top: 0;">Password reset code</h2>
                <p style="font-size: 14px; color: #a1a1aa;">Use this one-time code to reset your Kadam Production admin password:</p>
                <div style="background-color: #161926; padding: 20px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); text-align: center; margin: 20px 0;">
                  <span style="font-size: 32px; font-weight: 800; color: #38bdf8; letter-spacing: 6px;">${otp}</span>
                </div>
                <p style="font-size: 12px; color: #71717a;">Valid for 10 minutes.</p>
              </div>
            `,
          });
        } catch (err) {
          credentials.otpCode = null;
          credentials.otpExpiry = null;
          credentials.otpAttempts = 0;
          await vercelDb.setCredentials(credentials);
          console.error('[auth/reset-request] delivery failed', err instanceof Error ? err.name : 'unknown');
        }
      }
    }
  }

  const elapsed = Date.now() - startTime;
  if (elapsed < 800) await delay(800 - elapsed);
  return genericSuccess();
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('auth-reset-request', () => handlePost(request));
}
