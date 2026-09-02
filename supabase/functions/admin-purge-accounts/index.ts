import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

interface PurgeResult {
  user_id: string;
  bloom_id: string | null;
  ok: boolean;
  error?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

    // ── Authorize: either an admin JWT with delete_account privilege, or the cron secret
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "").trim();
    if (!token) return json({ error: "Missing authorization" }, 401);

    let adminId: string | null = null;
    if (token !== SERVICE_ROLE) {
      const asUser = createClient(SUPABASE_URL, ANON, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false },
      });
      const { data: { user }, error: userErr } = await asUser.auth.getUser();
      if (userErr || !user) return json({ error: "Invalid session" }, 401);

      const { data: allowed, error: privErr } = await admin.rpc("has_admin_privilege", {
        _user_id: user.id,
        _privilege: "delete_account",
      });
      if (privErr) return json({ error: privErr.message }, 500);
      if (!allowed) return json({ error: "Not authorized to purge accounts" }, 403);
      adminId = user.id;
    }

    // ── Input
    let body: { user_id?: string; dry_run?: boolean } = {};
    if (req.method === "POST") {
      try { body = await req.json(); } catch { /* empty body is fine */ }
    }
    const targetUser = typeof body.user_id === "string" && /^[0-9a-f-]{36}$/i.test(body.user_id)
      ? body.user_id
      : null;

    // ── Find accounts eligible for purge
    let q = admin
      .from("account_deletions")
      .select("id, user_id, purge_after, snapshot")
      .eq("status", "scheduled")
      .lte("purge_after", new Date().toISOString());
    if (targetUser) q = q.eq("user_id", targetUser);

    const { data: due, error: dueErr } = await q;
    if (dueErr) return json({ error: dueErr.message }, 500);

    const rows = due ?? [];
    if (body.dry_run) {
      return json({ dry_run: true, eligible: rows.length, users: rows.map((r) => r.user_id) });
    }

    const results: PurgeResult[] = [];
    for (const row of rows) {
      const bloomId = (row.snapshot as Record<string, unknown> | null)?.bloom_id as string ?? null;

      // Mark purged BEFORE deleting the auth user — the row may cascade away with it.
      await admin
        .from("account_deletions")
        .update({ status: "purged", purged_at: new Date().toISOString() })
        .eq("id", row.id);

      const { error: delErr } = await admin.auth.admin.deleteUser(row.user_id);
      if (delErr) {
        await admin.from("account_deletions").update({ status: "scheduled", purged_at: null }).eq("id", row.id);
        results.push({ user_id: row.user_id, bloom_id: bloomId, ok: false, error: delErr.message });
        continue;
      }

      await admin.from("ncf_action_logs").insert({
        admin_id: adminId,
        action_key: "account.purged",
        old_value: "pending_deletion",
        new_value: "purged",
        note: `Permanently deleted ${bloomId ?? row.user_id}`,
      });

      results.push({ user_id: row.user_id, bloom_id: bloomId, ok: true });
    }

    return json({
      purged: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});
