import { createClient } from '@libsql/client';
const url = 'libsql://kadam-production-kadamproduction.aws-ap-south-1.turso.io';
const token = process.env.TURSOKADAMPRODUCTION;
const db = createClient({ url, authToken: token });
const sql = process.argv.slice(2).join(' ');
if (!sql) { console.log('Usage: node db-query.mjs <SQL>'); process.exit(1); }
const res = await db.execute(sql);
console.log(JSON.stringify(res, null, 2));
await db.close();
