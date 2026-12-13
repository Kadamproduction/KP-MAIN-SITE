import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { vercelDb } from '@/utils/vercelDb';
import { hashPassword } from '@/utils/crypto';
import { adminTokenFrom } from '@/lib/adminToken';
import { assertSafeSmtpEndpoint, isValidEmail } from '@/lib/smtpSafety';
import { handleRoute } from '@/lib/api';

const OTP_COOLDOWN_MS = 60 * 1000;

async function handlePost(req: Request) {
  const session = await adminTokenFrom(req);
  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const creds = await vercelDb.getCredentials();
  if (creds.lastOtpSentAt && Date.now() - creds.lastOtpSentAt < OTP_COOLDOWN_MS) {
    return NextResponse.json(
      { error: 'Please wait a minute before requesting another OTP.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const settings = await vercelDb.getSettings();
  const recipientEmail = settings.from_email || settings.email;
  if (!isValidEmail(recipientEmail)) {
    return NextResponse.json(
      { error: 'A valid admin email address is not configured.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (!settings.smtp_user || !settings.smtp_pass) {
    return NextResponse.json(
      { error: 'SMTP is not fully configured. Please fill in the SMTP settings first.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let endpoint: { host: string; port: number };
  try {
    endpoint = await assertSafeSmtpEndpoint(
      settings.smtp_host || 'smtp-relay.brevo.com',
      settings.smtp_port || '587'
    );
  } catch {
    return NextResponse.json(
      { error: 'The configured SMTP host or port is not allowed.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  creds.otpCode = hashPassword(otp);
  creds.otpExpiry = Date.now() + 10 * 60 * 1000;
  creds.otpAttempts = 0;
  creds.lastOtpSentAt = Date.now();
  await vercelDb.setCredentials(creds);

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
      subject: 'Admin verification code',
      text: `Your one-time admin verification code is ${otp}. It expires in 10 minutes. Do not share it with anyone.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 25px; background-color: #0d0f19; color: #ffffff; border-radius: 16px; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #8b5cf6; margin-top: 0;">Verification code</h2>
          <p style="font-size: 14px; color: #a1a1aa;">Use this one-time code to change your Kadam Production admin credentials:</p>
          <div style="background-color: #161926; padding: 20px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: 800; color: #38bdf8; letter-spacing: 6px;">${otp}</span>
          </div>
          <p style="font-size: 12px; color: #71717a;">Valid for 10 minutes. If you did not request this, ignore this email.</p>
        </div>
      `,
    });
  } catch (err) {
    creds.otpCode = null;
    creds.otpExpiry = null;
    creds.otpAttempts = 0;
    await vercelDb.setCredentials(creds);
    console.error('[admin/send-otp] delivery failed', err instanceof Error ? err.name : 'unknown');
    return NextResponse.json(
      { error: 'Could not send the verification email. Please check the SMTP settings.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { success: true, message: 'A 6-digit verification code was sent to the registered admin email.' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleRoute('admin-send-otp', () => handlePost(request));
}
