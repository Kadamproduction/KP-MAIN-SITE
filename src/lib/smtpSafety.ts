import dns from 'dns/promises';
import net from 'net';

const ALLOWED_PORTS = new Set([25, 465, 587, 2525]);
const BLOCKED_HOST_SUFFIXES = ['.local', '.internal', '.localhost', '.home', '.lan'];

function isForbiddenIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return true;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isForbiddenIpv6(ip: string): boolean {
  const value = ip.toLowerCase().split('%')[0];
  if (value === '::' || value === '::1') return true;
  if (value.startsWith('fc') || value.startsWith('fd')) return true;
  if (/^fe[89ab]/.test(value)) return true;
  // IPv4-mapped addresses (::ffff:127.0.0.1)
  const mapped = value.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isForbiddenIpv4(mapped[1]);
  return false;
}

function isForbiddenIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isForbiddenIpv4(ip);
  if (family === 6) return isForbiddenIpv6(ip);
  return true;
}

export function parseSmtpPort(value: unknown): number | null {
  const port = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(port) && ALLOWED_PORTS.has(port) ? port : null;
}

/**
 * Validates an SMTP endpoint before nodemailer connects to it. Rejects
 * loopback/private/link-local addresses and non-standard ports so a stolen
 * admin session cannot use the mailer to probe the internal network.
 */
export async function assertSafeSmtpEndpoint(host: unknown, port: unknown): Promise<{ host: string; port: number }> {
  const cleanHost = typeof host === 'string' ? host.trim().toLowerCase() : '';
  if (!cleanHost || cleanHost.length > 253 || !/^[a-z0-9.-]+$/.test(cleanHost)) {
    throw new Error('Invalid SMTP host');
  }
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => cleanHost.endsWith(suffix))) {
    throw new Error('SMTP host is not allowed');
  }

  const cleanPort = parseSmtpPort(port);
  if (!cleanPort) throw new Error('Invalid SMTP port');

  const addresses = await dns.lookup(cleanHost, { all: true, verbatim: true });
  if (addresses.length === 0 || addresses.some((entry) => isForbiddenIp(entry.address))) {
    throw new Error('SMTP host is not allowed');
  }

  return { host: cleanHost, port: cleanPort };
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
}
