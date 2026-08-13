#!/usr/bin/env node
/**
 * Blocks deploys when required database functions are missing.
 * Usage: node scripts/db-health-check.mjs
 * Reads VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY (falls back to .env).
 */
import fs from "node:fs";

function loadEnv() {
  const env = { ...process.env };
  try {
    for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2];
    }
  } catch {}
  return env;
}

const env = loadEnv();
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("[db-health] FAIL: missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY");
  process.exit(1);
}

const res = await fetch(`${url}/rest/v1/rpc/db_health_check`, {
  method: "POST",
  headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: "{}",
});

if (!res.ok) {
  console.error(`[db-health] FAIL: health RPC returned ${res.status} ${await res.text()}`);
  process.exit(1);
}

const report = await res.json();
console.log("[db-health]", JSON.stringify(report, null, 2));

if (!report?.healthy) {
  console.error("[db-health] FAIL: missing/broken database functions ->", report?.missing);
  process.exit(1);
}
if (!/^BLM-[A-Z0-9]{6}$/.test(report.sample_bloom_id || "")) {
  console.error("[db-health] FAIL: Bloom ID generation produced an invalid value:", report.sample_bloom_id);
  process.exit(1);
}
console.log("[db-health] OK — all required database functions present.");
