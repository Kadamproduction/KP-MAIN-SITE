import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { vercelDb } from '@/utils/vercelDb';
import { adminTokenFrom } from '@/lib/adminToken';
import { assertSafeSmtpEndpoint, isValidEmail } from '@/lib/smtpSafety';

function noStore(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: Request) {
  try {
    const session = await adminTokenFrom(req);
    if (!session) return noStore({ error: 'Unauthorized.' }, 401);

    const { testEmail, smtp_host, smtp_port, smtp_user, smtp_pass, from_email } = await req.json();

    if (!isValidEmail(testEmail)) {
      return noStore({ error: 'Please provide a valid recipient test email address.' }, 400);
    }

    const settings = await vercelDb.getSettings();
    const host = smtp_host || settings.smtp_host || 'smtp-relay.brevo.com';
    const port = smtp_port || settings.smtp_port || '587';
    const user = smtp_user || settings.smtp_user;
    const pass =
      smtp_pass && smtp_pass !== '********' ? smtp_pass : settings.smtp_pass;
    const from = from_email || settings.from_email || settings.email;

    if (!user || !pass) {
      return noStore({ error: 'SMTP username and password are required to send emails.' }, 400);
    }
    if (!isValidEmail(from)) {
      return noStore({ error: 'A valid From address is required.' }, 400);
    }

    let endpoint: { host: string; port: number };
    try {
      endpoint = await assertSafeSmtpEndpoint(host, port);
    } catch {
      return noStore({ error: 'That SMTP host or port is not allowed.' }, 400);
    }

    const transporter = nodemailer.createTransport({
      host: endpoint.host,
      port: endpoint.port,
      secure: endpoint.port === 465,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    await transporter.sendMail({
      from: `Kadam Production <${from}>`,
      to: testEmail,
      subject: 'Kadam Production - Test Email Notification',
      text: `This is a test email from the Kadam Production admin dashboard. The SMTP relay accepted the connection.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #0d0d11; color: #ffffff; border-radius: 12px;">
          <h2 style="color: #8b5cf6; margin-top: 0;">SMTP connection verified</h2>
          <p style="font-size: 14px; color: #cccccc;">This is a test email from the <strong>Kadam Production Admin Dashboard</strong>.</p>
          <p style="font-size: 12px; color: #71717a;">If you did not request this, no action is needed.</p>
        </div>
      `,
    });

    return noStore({ success: true, message: 'Test email sent successfully.' });
  } catch (err) {
    console.error('[admin/test-smtp] failed', err instanceof Error ? err.name : 'unknown');
    return noStore({ error: 'Failed to send the test email. Please verify the SMTP settings.' }, 500);
  }
}

export const dynamic = 'force-dynamic';
