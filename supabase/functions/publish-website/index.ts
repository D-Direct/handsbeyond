// "Publish to website" for the admin site (admin.handsbeyond.com).
//
// The public website is built ahead of time from the database. This function
// asks Cloudflare to rebuild it, so task changes saved in the admin go live.
// The Cloudflare deploy hook link is kept here as a secret (anyone with it
// could start builds), never in the browser.
//
// Setup (once):
//  1. Cloudflare > Workers & Pages > handsbeyond > Settings > Builds >
//     Deploy Hooks: create a hook for the "main" branch and copy its link.
//  2. Supabase > Edge Functions > Secrets: add WEBSITE_DEPLOY_HOOK_URL = that link.
//
// Only active logins whose role is admin can use it. Each publish is recorded
// in the `settings` table (key website_published_at).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Use POST." });

  // Act as the signed-in person, so the database's own access rules apply.
  const auth = req.headers.get("Authorization") ?? "";
  const key = req.headers.get("apikey") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, key, { global: { headers: { Authorization: auth } } });

  const { data: { user } } = await db.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (!user) return reply(401, { error: "Please sign in again." });
  const { data: me } = await db.from("profiles").select("role, is_active").eq("id", user.id).maybeSingle();
  if (!me || me.role !== "admin" || !me.is_active) return reply(403, { error: "Only admins can publish the website." });

  const hook = Deno.env.get("WEBSITE_DEPLOY_HOOK_URL");
  if (!hook) return reply(503, { error: "Publishing isn't set up yet: the Cloudflare publish link still needs to be added (see the setup notes)." });

  const res = await fetch(hook, { method: "POST" });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    console.error("Deploy hook failed", res.status, JSON.stringify(body));
    return reply(502, { error: "Cloudflare didn't accept the publish request. Please try again in a minute." });
  }

  const now = new Date().toISOString();
  await db.from("settings").upsert({
    key: "website_published_at",
    value: now,
    description: "When the website was last published from the admin Tasks page.",
    updated_at: now,
  });

  return reply(200, { ok: true, build: body.result?.build_uuid ?? null, alreadyQueued: !!body.result?.already_exists });
});
