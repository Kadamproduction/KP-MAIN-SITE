import { createHash } from "crypto";
import { readFileSync } from "fs";
import bcrypt from "bcryptjs";

const env = Object.fromEntries(
  readFileSync(new URL("../work/app-fix/.env.local", import.meta.url), "utf8")
    .split(/\r?\n/).filter((l) => l.includes("="))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);
const BASE = env.TURSO_DATABASE_URL.replace(/^libsql:\/\//, "https://").replace(/\/$/, "");
const TOKEN = env.TURSO_AUTH_TOKEN;

async function pipeline(stmts) {
  const res = await fetch(`${BASE}/v2/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ requests: stmts.map((s) => ({ type: "execute", stmt: s })) }),
  });
  const j = await res.json();
  return j.results.map((r) => {
    if (r.type === "error") return { error: r.error?.message ?? "error" };
    const out = r.response?.result;
    if (!out) return {};
    return { rows: out.rows.map((row) => row.map((c) => (c.type === "null" ? null : c.value ?? c.text ?? null))), cols: out.cols?.map((c) => c.name) };
  });
}
const txt = (v) => ({ type: "text", value: v == null ? null : String(v) });
const Q = (sql, args = []) => ({ sql, args: args.map(txt) });

const TABLES = ["users","orders","leads","finance","notifications","teams","team_members","order_assignments","sessions","audit_log","items","categories","subcategories","order_items","password_resets"];

async function counts() {
  const out = {};
  for (const t of TABLES) {
    const [r] = await pipeline([Q(`SELECT COUNT(*) FROM ${t}`)]);
    out[t] = Number(r.rows?.[0]?.[0] ?? -1);
  }
  const [live] = await pipeline([Q(`SELECT COUNT(*), COALESCE(SUM(quantity),0) FROM items WHERE deleted_at IS NULL`)]);
  out.liveItems = Number(live.rows?.[0]?.[0] ?? -1);
  out.liveUnits = Number(live.rows?.[0]?.[1] ?? -1);
  const [smtp] = await pipeline([Q(`SELECT key, value FROM settings WHERE key LIKE 'smtp_%' OR key = 'brevo_api_key' ORDER BY key`)]);
  const rows = (smtp.rows ?? []).map((r) => ({ k: r[0], v: r[1] }));
  out.smtpKeys = rows.map((r) => r.k);
  out.smtpHash = createHash("sha256").update(JSON.stringify(rows)).digest("hex").slice(0, 16);
  const [settings] = await pipeline([
    Q(`SELECT value FROM settings WHERE key = 'scan_enabled'`),
    Q(`SELECT value FROM settings WHERE key = 'invoice_number_counter'`),
    Q(`SELECT value FROM settings WHERE key = 'invoice_prefix'`),
  ]);
  out.scanEnabled = settings[0]?.rows?.[0]?.[0] ?? null;
  out.invoiceCounter = settings[1]?.rows?.[0]?.[0] ?? null;
  out.invoicePrefix = settings[2]?.rows?.[0]?.[0] ?? null;
  return out;
}

async function order1() {
  const [r] = await pipeline([Q(`SELECT id, client_name, status, setup_date, setup_time, setup_end_date, setup_end_time, event_date, event_time, order_number FROM orders WHERE id = 1 AND deleted_at IS NULL`)]);
  console.log("ORDER1:", JSON.stringify(r.rows));
  const [all] = await pipeline([Q(`SELECT id, client_name, status, setup_date, setup_end_date, setup_end_time, event_date FROM orders WHERE deleted_at IS NULL ORDER BY id`)]);
  console.log("ALL ORDERS:", JSON.stringify(all.rows));
}

async function createQa9() {
  const hash = await bcrypt.hash("Qa9Pass!2026", 12);
  const [r] = await pipeline([
    Q(`INSERT INTO users (name, email, password, role, active, must_change_pwd, created_at) VALUES (?, ?, ?, 'admin', 1, 0, unixepoch()) RETURNING id`, ["QA9 TEST Admin", "qa9adm@test.local", hash]),
  ]);
  console.log("QA9 admin:", JSON.stringify(r));
  const [o] = await pipeline([
    Q(`INSERT INTO orders (client_name, contact_person, contact_phone, contact_email, event_date, event_time, setup_date, setup_time, setup_end_date, setup_end_time, total_budget, status, gst_enabled, created_at) VALUES (?, 'QA9', '9999999999', 'qa9ord@test.local', '2027-01-20', '18:00', '2027-01-20', '10:00', NULL, NULL, 50000, 'draft', 0, unixepoch()) RETURNING id`, ["QA9 TEST Order A"]),
  ]);
  console.log("QA9 order (no setup end):", JSON.stringify(o));
  const [ob] = await pipeline([
    Q(`INSERT INTO orders (client_name, contact_person, contact_phone, contact_email, event_date, event_time, setup_date, setup_time, setup_end_date, setup_end_time, total_budget, status, gst_enabled, created_at) VALUES (?, 'QA9', '9999999999', 'qa9ord2@test.local', '2027-02-10', '18:00', '2027-02-10', '10:00', '2027-02-10', '14:00', 70000, 'draft', 0, unixepoch()) RETURNING id`, ["QA9 TEST Order B"]),
  ]);
  console.log("QA9 order B (future, with setup end):", JSON.stringify(ob));
  const [oc] = await pipeline([
    Q(`INSERT INTO orders (client_name, contact_person, contact_phone, contact_email, event_date, event_time, setup_date, setup_time, setup_end_date, setup_end_time, total_budget, status, gst_enabled, created_at) VALUES (?, 'QA9', '9999999999', 'qa9ord3@test.local', '2026-12-01', '18:00', '2026-12-01', '10:00', '2026-12-01', '14:00', 30000, 'ongoing', 0, unixepoch()) RETURNING id`, ["QA9 TEST Order C"]),
  ]);
  console.log("QA9 order C (past ongoing):", JSON.stringify(oc));
}

async function setQa9End(orderId, date, time) {
  const [r] = await pipeline([Q(`UPDATE orders SET setup_end_date = ?, setup_end_time = ? WHERE id = ? AND client_name LIKE 'QA9%'`, [date, time, orderId])]);
  console.log("set end:", JSON.stringify(r));
}

async function clean() {
  const [u] = await pipeline([Q(`SELECT id FROM users WHERE email LIKE '%qa9%' OR name LIKE 'QA9%'`)]);
  const userIds = (u.rows ?? []).map((r) => Number(r[0]));
  const [o] = await pipeline([Q(`SELECT id FROM orders WHERE client_name LIKE 'QA9%'`)]);
  const orderIds = (o.rows ?? []).map((r) => Number(r[0]));
  const [t] = await pipeline([Q(`SELECT id FROM teams WHERE name LIKE 'QA9%'`)]);
  const teamIds = (t.rows ?? []).map((r) => Number(r[0]));
  const stmts = [];
  if (userIds.length) {
    const list = userIds.join(",");
    stmts.push(
      Q(`DELETE FROM notifications WHERE user_id IN (${list})`),
      Q(`DELETE FROM team_members WHERE user_id IN (${list})`),
      Q(`DELETE FROM order_assignments WHERE user_id IN (${list})`),
      Q(`DELETE FROM sessions WHERE user_id IN (${list})`),
      Q(`DELETE FROM audit_log WHERE user_id IN (${list})`),
      Q(`DELETE FROM users WHERE id IN (${list})`),
    );
  }
  if (orderIds.length) {
    const list = orderIds.join(",");
    stmts.push(
      Q(`DELETE FROM finance WHERE order_id IN (${list})`),
      Q(`DELETE FROM order_items WHERE order_id IN (${list})`),
      Q(`DELETE FROM order_assignments WHERE order_id IN (${list})`),
      Q(`DELETE FROM notifications WHERE order_id IN (${list})`),
      Q(`DELETE FROM orders WHERE id IN (${list})`),
    );
  }
  if (teamIds.length) {
    const list = teamIds.join(",");
    stmts.push(Q(`DELETE FROM team_members WHERE team_id IN (${list})`), Q(`DELETE FROM teams WHERE id IN (${list})`));
  }
  stmts.push(Q(`DELETE FROM audit_log WHERE CAST(entity_id AS INTEGER) IN (SELECT id FROM orders WHERE client_name LIKE 'QA9%')`));
  const res = await pipeline(stmts);
  res.forEach((r, i) => console.log("clean", i, r.error ?? "ok"));
  console.log("qa9 users left:", JSON.stringify((await pipeline([Q(`SELECT id, email FROM users WHERE email LIKE '%qa9%' OR name LIKE 'QA9%'`)]))[0].rows));
  console.log("qa9 orders left:", JSON.stringify((await pipeline([Q(`SELECT id, client_name FROM orders WHERE client_name LIKE 'QA9%'`)]))[0].rows));
  console.log("qa9 teams left:", JSON.stringify((await pipeline([Q(`SELECT id, name FROM teams WHERE name LIKE 'QA9%'`)]))[0].rows));
  const [audit] = await pipeline([Q(`SELECT COUNT(*) FROM audit_log WHERE after LIKE '%QA9%' OR action LIKE '%QA9%'`)]);
  console.log("qa9 audit rows:", audit.rows?.[0]?.[0]);
}

const cmd = process.argv[2];
if (cmd === "counts") console.log(JSON.stringify(await counts(), null, 1));
else if (cmd === "order1") await order1();
else if (cmd === "create") await createQa9();
else if (cmd === "setend") await setQa9End(process.argv[3], process.argv[4], process.argv[5]);
else if (cmd === "clean") await clean();
else console.log("use: counts | order1 | create | setend | clean");
