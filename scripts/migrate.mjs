import fs from "node:fs";
import path from "node:path";
import pg from "pg";

// Carga .env.local sin imprimir valores
for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const i = l.indexOf("=");
  if (i > 0 && !process.env[l.slice(0, i)]) process.env[l.slice(0, i)] = l.slice(i + 1).trim().replace(/^["']|["']$/g, "");
}
const url = process.env.SUPABASE_DB_URL;
if (!url) { console.error("Falta SUPABASE_DB_URL en .env.local"); process.exit(1); }

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
await client.query(`create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())`);
const done = new Set((await client.query("select name from public._migrations")).rows.map((r) => r.name));

const dir = "supabase/migrations";
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(f)) { console.log("ya aplicada:", f); continue; }
  try {
    await client.query("begin");
    await client.query(fs.readFileSync(path.join(dir, f), "utf8"));
    await client.query("insert into public._migrations(name) values($1)", [f]);
    await client.query("commit");
    console.log("aplicada:", f);
  } catch (e) {
    await client.query("rollback");
    console.error("ERROR en", f, "->", e.message);
    process.exit(1);
  }
}
await client.query("alter table public._migrations enable row level security");
await client.end();
