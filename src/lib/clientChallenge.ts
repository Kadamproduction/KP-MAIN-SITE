// Browser helper for the self-hosted challenge. It only fetches a signed
// server challenge, solves the short proof-of-work when one is required, and
// returns hidden form fields. No third-party script or key is involved.

export type ChallengePayload = {
  token: string;
  nonce: string;
  honeypot: string;
};

function hexLeadingZeroBits(hex: string): number {
  let bits = 0;
  for (const ch of hex) {
    const n = parseInt(ch, 16);
    if (n === 0) { bits += 4; continue; }
    if (n < 2) return bits + 3;
    if (n < 4) return bits + 2;
    if (n < 8) return bits + 1;
    return bits;
  }
  return bits;
}

async function solveProof(token: string, difficulty: number): Promise<string> {
  if (difficulty <= 0) return '0';
  const enc = new TextEncoder();
  for (let nonce = 0; nonce < 5_000_000; nonce++) {
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${token}:${nonce}`));
    const bytes = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
    if (hexLeadingZeroBits(hex) >= difficulty) return String(nonce);
  }
  return '';
}

export async function prefetchChallengeSession(): Promise<void> {
  try {
    await fetch('/api/auth/challenge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ scope: 'session', account: '' }),
    });
  } catch {
    // The submission path will fetch a fresh challenge and show a safe error.
  }
}

export async function getChallengePayload(scope: string, account: string): Promise<ChallengePayload> {
  const res = await fetch('/api/auth/challenge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ scope, account }),
  });
  if (!res.ok) throw new Error('Security check could not start. Please reload and try again.');
  const data = (await res.json()) as { token?: string; difficulty?: number };
  if (!data.token || typeof data.difficulty !== 'number') {
    throw new Error('Security check could not start. Please reload and try again.');
  }
  const nonce = await solveProof(data.token, data.difficulty);
  if (!nonce) throw new Error('Security check could not complete. Please reload and try again.');
  return { token: data.token, nonce, honeypot: '' };
}
