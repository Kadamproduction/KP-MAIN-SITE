// Automated regression check: public pages and endpoints must never return
// secret fields. It reports key names only, never values.
//
// Usage: npm run check:secrets            (production)
//        BASE_URL=http://localhost:3000 npm run check:secrets
//
// Exit code 1 means a forbidden key or private-key marker was found.

const BASE = (process.env.BASE_URL || process.argv[2] || "https://www.kadamproduction.in").replace(/\/+$/, "");

const TARGETS = [
  { path: "/", type: "page" },
  { path: "/about", type: "page" },
  { path: "/services", type: "page" },
  { path: "/gallery", type: "page" },
  { path: "/contact", type: "page" },
  { path: "/privacy", type: "page" },
  { path: "/terms", type: "page" },
  { path: "/refund", type: "page" },
  { path: "/cookies", type: "page" },
  { path: "/admin/login", type: "page" },
  { path: "/api/public/data", type: "json" },
  { path: "/api/admin/session", type: "json" },
  { path: "/api/admin/data", type: "json" },
  { path: "/api/admin/credentials", type: "json" },
  { path: "/api/upload", type: "json" },
  { path: "/sitemap.xml", type: "text" },
  { path: "/robots.txt", type: "text" },
  { path: "/api/auth/login", type: "json", method: "POST", body: "{}" },
  { path: "/api/auth/reset-confirm", type: "json", method: "POST", body: "{}" },
];

// Key names that must never leave a public response.
const FORBIDDEN_KEY = new RegExp(
  "^(smtp_[a-z0-9_]*|password|passwd|password_hash|passwordhash|secret|client_secret|" +
    "token|access_token|refresh_token|auth_token|private_key|privkey|privatekey|" +
    "credential|credentials|api_key|apikey|auth_key|otp|otp_code|otp_hash)$",
  "i"
);

// Markers of a leaked value, not just a field name.
const FORBIDDEN_TEXT = [
  /smtp_pass/i,
  /BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/,
  /"client_secret"\s*:/i,
  /"refresh_token"\s*:/i,
  /api[_-]?key\s*[:=]\s*["'][A-Za-z0-9_-]{16,}/i,
];

function scanJson(value, path, found) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanJson(item, `${path}[${index}]`, found));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const next = path ? `${path}.${key}` : key;
      if (FORBIDDEN_KEY.test(key)) found.push(next);
      scanJson(child, next, found);
    }
  }
}

function scanText(text, found) {
  // JSON keys, including escaped quotes inside Next.js RSC payloads.
  const keyPattern = /\\?"([A-Za-z0-9_]+)\\?"\s*:/g;
  let match;
  while ((match = keyPattern.exec(text)) !== null) {
    if (FORBIDDEN_KEY.test(match[1])) found.push(match[1]);
  }
  for (const pattern of FORBIDDEN_TEXT) {
    if (pattern.test(text)) found.push(`value-pattern:${pattern.source.slice(0, 24)}`);
  }
}

const results = [];
let failed = 0;

for (const target of TARGETS) {
  const url = `${BASE}${target.path}`;
  let status = 0;
  let contentType = "";
  const found = [];
  try {
    const response = await fetch(url, {
      method: target.method || "GET",
      headers: {
        "user-agent": "KP-public-secrets-check/1.0",
        ...(target.body ? { "content-type": "application/json" } : {}),
      },
      body: target.body,
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    status = response.status;
    contentType = response.headers.get("content-type") || "";
    const isText =
      contentType.includes("json") ||
      contentType.includes("text") ||
      contentType.includes("xml") ||
      contentType.includes("javascript");
    if (isText) {
      const text = await response.text();
      if (contentType.includes("json")) {
        try {
          scanJson(JSON.parse(text), "", found);
        } catch {
          scanText(text, found);
        }
        // A field name can also hide in a value (for example a key/value list).
        if (/\bsmtp_[a-z0-9_]+\b/i.test(text)) found.push("value:smtp_field");
        if (/BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/.test(text)) found.push("value:private_key");
      } else {
        scanText(text, found);
      }
    }
  } catch (error) {
    found.push(`fetch-error:${error?.name || "error"}`);
  }

  const unique = [...new Set(found)];
  if (unique.length > 0) failed += 1;
  results.push({ path: target.path, status, contentType: contentType.split(";")[0], found: unique });
}

for (const row of results) {
  const mark = row.found.length > 0 ? "FAIL" : "PASS";
  console.log(
    `${mark} ${String(row.status).padEnd(3)} ${row.contentType.padEnd(24)} ${row.path}` +
      (row.found.length ? `  -> ${row.found.join(", ")}` : "")
  );
}

console.log(
  `\n${results.length - failed}/${results.length} public targets clean on ${BASE}. ` +
    (failed ? `${failed} target(s) exposed a forbidden field.` : "No secret keys found.")
);
process.exit(failed ? 1 : 0);
