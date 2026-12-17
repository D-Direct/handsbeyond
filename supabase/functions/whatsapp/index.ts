// WhatsApp for Hands Beyond (Meta WhatsApp Cloud API, one business number).
//
// One function, three jobs:
//  * GET  ?hub.mode=subscribe...  Meta checks the webhook link once at setup.
//  * POST from Meta (signed)      Incoming customer messages and delivery
//                                 updates. A customer message is added to the
//                                 chat of their open job, or to wa_inbox.
//  * POST ?run=send (secret)      Sends what is waiting: job updates
//                                 (notifications rows) and chat messages to
//                                 customers (job_messages rows). Called every
//                                 minute by a database schedule (see README).
//
// TEST MODE (the default): only numbers in WA_TEST_NUMBERS get messages.
// Everything else stays waiting. Set WA_MODE=live only after the team approves.
// Updates older than 24 hours are never sent (marked failed, "expired"), so
// switching to live doesn't send a backlog.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   WA_TOKEN            permanent access token (Meta system user)
//   WA_PHONE_NUMBER_ID  the business number's id in WhatsApp Manager
//   WA_APP_SECRET       Meta app secret, to check that webhooks come from Meta
//   WA_VERIFY_TOKEN     any long random text; typed into Meta's webhook setup
//   WA_CRON_SECRET      any long random text; used by the send schedule
//   WA_MODE             "test" (default) or "live"
//   WA_TEST_NUMBERS     comma-separated numbers (or WhatsApp user IDs) allowed in test mode, e.g. 94771234567
//   WA_GRAPH_VERSION    optional, default v26.0
//   SITE_URL            optional, default https://handsbeyond.com
//
// Deploy without JWT checks (Meta can't send a Supabase login):
//   supabase functions deploy whatsapp --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string, d = "") => Deno.env.get(k) ?? d;
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const live = env("WA_MODE") === "live";
// Phone numbers become digits; WhatsApp user IDs (e.g. "LK.abc123") are kept as typed.
const testNumbers = new Set(env("WA_TEST_NUMBERS").split(",").map((s) => s.trim()).map((s) => (/[a-z]/i.test(s) ? s : digits(s))).filter(Boolean));
const site = env("SITE_URL", "https://handsbeyond.com").replace(/\/$/, "");
const DAY = 24 * 3600 * 1000;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Phone in WhatsApp's form: digits only, with country code. Local 07x numbers become 947x. */
export function digits(raw: string | null | undefined): string {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("0")) d = "94" + d.slice(1);
  return d;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  if (req.method === "GET") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && env("WA_VERIFY_TOKEN") &&
      url.searchParams.get("hub.verify_token") === env("WA_VERIFY_TOKEN");
    return ok ? new Response(url.searchParams.get("hub.challenge") ?? "") : new Response("Forbidden", { status: 403 });
  }
  if (req.method !== "POST") return json(405, { error: "Use POST." });

  if (url.searchParams.get("run") === "send") {
    if (!env("WA_CRON_SECRET") || req.headers.get("x-hb-secret") !== env("WA_CRON_SECRET")) return json(403, { error: "Forbidden" });
    if (!env("WA_TOKEN") || !env("WA_PHONE_NUMBER_ID")) return json(200, { skipped: "WhatsApp is not set up yet" });
    return json(200, await sendWaiting());
  }

  // Webhook from Meta: check the signature on the exact bytes received.
  const raw = await req.text();
  if (!(await signedByMeta(raw, req.headers.get("x-hub-signature-256")))) return json(401, { error: "Bad signature" });
  try {
    await handleWebhook(JSON.parse(raw));
  } catch (e) {
    console.error("webhook", e);
  }
  return json(200, { ok: true }); // Always 200, or Meta retries for days.
});

async function signedByMeta(raw: string, header: string | null): Promise<boolean> {
  const secret = env("WA_APP_SECRET");
  if (!secret || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  const given = header.slice(7);
  if (given.length !== hex.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

// ---------------------------------------------------------------- receiving

type WaMessage = { id: string; from?: string; from_user_id?: string; type: string; text?: { body: string }; button?: { text: string }; interactive?: { button_reply?: { title: string } } };
type WaStatus = { id: string; status: string; errors?: { title?: string }[] };

async function handleWebhook(body: { entry?: { changes?: { value?: { messages?: WaMessage[]; statuses?: WaStatus[] } }[] }[] }) {
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const m of change.value?.messages ?? []) await receive(m);
      for (const s of change.value?.statuses ?? []) await delivery(s);
    }
  }
}

async function receive(m: WaMessage) {
  const from = digits(m.from); // may be empty: customers with a username can hide their number
  const userId = m.from_user_id ?? null;
  const text = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ??
    `[${m.type} message: please ask the customer to send text, or call them]`;

  // Match the sender to a customer: by WhatsApp's private ID first, then by phone.
  const { data: customers } = await db.from("customers").select("id, phone, wa_user_id");
  const customer = (customers ?? []).find((c) => userId && c.wa_user_id === userId) ??
    (customers ?? []).find((c) => from && c.phone && digits(c.phone) === from) ?? null;

  if (customer) {
    // Remember the ID, so we can still reach them if they later hide their number.
    await db.from("customers").update({ wa_last_inbound_at: new Date().toISOString(), ...(userId ? { wa_user_id: userId } : {}) }).eq("id", customer.id);
    // Their open job with the nearest date.
    const { data: jobs } = await db.from("bookings").select("id, agent_id, scheduled_start")
      .eq("customer_id", customer.id).not("status", "in", "(closed,cancelled)")
      .order("scheduled_start", { ascending: false }).limit(1);
    const job = jobs?.[0];
    if (job) {
      const { error } = await db.from("job_messages").insert({ booking_id: job.id, sender: "customer", body: text, via: "whatsapp", wa_id: m.id });
      if (!error && job.agent_id) {
        const { data: a } = await db.from("agents").select("profile_id").eq("id", job.agent_id).maybeSingle();
        if (a?.profile_id) await db.from("notifications").insert({ profile_id: a.profile_id, channel: "push", template: "new_message", booking_id: job.id });
      }
      if (!error || error.code === "23505") return; // 23505: already received (Meta retry)
      console.error("chat insert", error);
    }
  }
  await db.from("wa_inbox").upsert({ from_phone: from || null, wa_user_id: userId, customer_id: customer?.id ?? null, body: text, wa_id: m.id }, { onConflict: "wa_id", ignoreDuplicates: true });
}

const statusRank: Record<string, number> = { queued: 0, sent: 1, delivered: 2, read: 3, failed: 4 };

async function delivery(s: WaStatus) {
  const st = s.status === "failed" ? "failed" : s.status;
  if (!(st in statusRank)) return;
  // Chat messages keep the detailed status; job updates only know sent/delivered/failed.
  const { data: msg } = await db.from("job_messages").select("id, wa_status").eq("wa_id", s.id).maybeSingle();
  if (msg) {
    if (statusRank[st] > statusRank[msg.wa_status ?? "queued"]) await db.from("job_messages").update({ wa_status: st }).eq("id", msg.id);
    return;
  }
  const n = st === "read" ? "delivered" : st;
  if (n === "delivered" || n === "failed") {
    await db.from("notifications").update({ status: n, ...(n === "failed" ? { provider_ref: `failed: ${s.errors?.[0]?.title ?? ""}`.slice(0, 200) } : {}) })
      .eq("provider_ref", s.id);
  }
}

// ---------------------------------------------------------------- sending

type Sent = { ok: true; id: string } | { ok: false; error: string };

async function callMeta(payload: Record<string, unknown>): Promise<Sent> {
  const res = await fetch(`https://graph.facebook.com/${env("WA_GRAPH_VERSION", "v26.0")}/${env("WA_PHONE_NUMBER_ID")}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("WA_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: String(body?.error?.message ?? res.status).slice(0, 180) };
  return { ok: true, id: body.messages?.[0]?.id ?? "" };
}

/** Template values may not hold line breaks or long runs of spaces. */
const clean = (p: string) => (p || "-").replace(/\s+/g, " ").trim().slice(0, 200) || "-";

/** Who to send to: the phone number, WhatsApp's private ID, or both (the number wins). */
type To = { phone: string; userId: string | null };
const address = (to: To) => ({ ...(to.phone ? { to: to.phone } : {}), ...(to.userId ? { recipient: to.userId } : {}) });

/** An approved template, with the job page as its button link. */
const template = (to: To, name: string, params: string[], bookingId: string) =>
  callMeta({
    ...address(to),
    type: "template",
    template: {
      name,
      language: { code: "en" },
      components: [
        { type: "body", parameters: params.map((p) => ({ type: "text", text: clean(p) })) },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: bookingId }] },
      ],
    },
  });

type Job = {
  id: string; reference: string; scheduled_start: string; agent_id: string | null;
  customers: { id: string; full_name: string; phone: string | null; wa_user_id: string | null; whatsapp_opt_in: boolean; wa_last_inbound_at: string | null } | null;
  tasks: { name_en: string } | null;
};

async function loadJob(id: string): Promise<{ job: Job; agentName: string } | null> {
  const { data } = await db.from("bookings")
    .select("id, reference, scheduled_start, agent_id, customers(id, full_name, phone, wa_user_id, whatsapp_opt_in, wa_last_inbound_at), tasks(name_en)")
    .eq("id", id).maybeSingle();
  if (!data) return null;
  const job = data as unknown as Job;
  let agentName = "Your helper";
  if (job.agent_id) {
    const { data: a } = await db.from("agents").select("full_name").eq("id", job.agent_id).maybeSingle();
    if (a?.full_name) agentName = String(a.full_name).split(" ")[0];
  }
  return { job, agentName };
}

const money = (n: unknown) => `LKR ${Number(n ?? 0).toLocaleString("en", { maximumFractionDigits: 2 })}`;
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Colombo" });

/** Body values for each template, in the order of docs/whatsapp-messages.md. */
async function paramsFor(name: string, job: Job, agentName: string): Promise<string[] | null> {
  const first = (job.customers?.full_name ?? "").split(" ")[0] || "there";
  const task = job.tasks?.name_en ?? "your request";
  switch (name) {
    case "request_received": return [first, job.reference, task];
    case "price_to_accept": {
      const { data } = await db.from("booking_offers").select("proposed_amount").eq("booking_id", job.id)
        .not("proposed_amount", "is", null).order("responded_at", { ascending: false }).limit(1);
      return [first, job.reference, task, money(data?.[0]?.proposed_amount)];
    }
    case "agent_assigned": return [first, agentName, task, when(job.scheduled_start), job.reference];
    case "agent_on_the_way":
    case "visit_started":
    case "visit_done": return [agentName, job.reference];
    case "report_ready": return [job.reference];
    case "budget_request": {
      const { data } = await db.from("budget_requests").select("amount, note").eq("booking_id", job.id)
        .order("created_at", { ascending: false }).limit(1);
      return [agentName, money(data?.[0]?.amount), job.reference, data?.[0]?.note ?? ""];
    }
    case "job_cancelled": return [job.reference, task];
    case "no_agent_found": return [first, task];
    default: return null;
  }
}

/** May this number get messages now? In test mode only listed numbers. */
const allowed = (to: To) => (!!to.phone || !!to.userId) && (live || testNumbers.has(to.phone) || (!!to.userId && testNumbers.has(to.userId)));
const toOf = (c: { phone: string | null; wa_user_id: string | null }): To => ({ phone: digits(c.phone), userId: c.wa_user_id });

async function sendWaiting() {
  const since = new Date(Date.now() - DAY).toISOString();
  const result = { updates: 0, chats: 0, expired: 0, failed: 0 };

  // Never send old news.
  const { count: oldN } = await db.from("notifications").update({ status: "failed", provider_ref: "expired" }, { count: "exact" })
    .eq("channel", "whatsapp").eq("status", "queued").lt("created_at", since);
  const { count: oldC } = await db.from("job_messages").update({ wa_status: "failed" }, { count: "exact" })
    .eq("wa_status", "queued").lt("created_at", since);
  result.expired = (oldN ?? 0) + (oldC ?? 0);

  // 1. Job updates.
  const { data: updates } = await db.from("notifications").select("id, template, booking_id")
    .eq("channel", "whatsapp").eq("status", "queued").order("created_at").limit(50);
  for (const n of updates ?? []) {
    const loaded = n.booking_id ? await loadJob(n.booking_id) : null;
    const c = loaded?.job.customers;
    const fail = (why: string) => db.from("notifications").update({ status: "failed", provider_ref: why.slice(0, 200) }).eq("id", n.id);
    if (!loaded || !c) { await fail("no job"); continue; }
    if (!c.whatsapp_opt_in) { await fail("no WhatsApp consent"); continue; }
    const to = toOf(c);
    if (!allowed(to)) continue; // test mode: wait (expires after 24 h)
    const params = await paramsFor(n.template, loaded.job, loaded.agentName);
    if (!params) { await fail("unknown template"); continue; }
    const r = await template(to, n.template, params, loaded.job.id);
    if (r.ok) {
      await db.from("notifications").update({ status: "sent", provider_ref: r.id, sent_at: new Date().toISOString() }).eq("id", n.id);
      result.updates++;
    } else {
      await fail(r.error);
      result.failed++;
    }
  }

  // 2. Chat messages from agents / staff to customers.
  const { data: chats } = await db.from("job_messages").select("id, booking_id, sender, body")
    .eq("wa_status", "queued").order("created_at").limit(50);
  for (const m of chats ?? []) {
    const loaded = await loadJob(m.booking_id);
    const c = loaded?.job.customers;
    const to = c ? toOf(c) : null;
    if (!loaded || !c?.whatsapp_opt_in || !to || (!to.phone && !to.userId)) { await db.from("job_messages").update({ wa_status: null }).eq("id", m.id); continue; }
    if (!allowed(to)) continue;
    const who = m.sender === "agent" ? loaded.agentName : "Hands Beyond team";
    // Free text only within 24 h of the customer's last WhatsApp message;
    // otherwise an approved "new_message" template invites them to reply.
    const open = c.wa_last_inbound_at && Date.now() - new Date(c.wa_last_inbound_at).getTime() < DAY - 60000;
    const r = open
      ? await callMeta({ ...address(to), type: "text", text: { body: `${who} (job ${loaded.job.reference}):\n${m.body}` } })
      : await template(to, "new_message", [who, loaded.job.reference, m.body.slice(0, 200)], loaded.job.id);
    if (r.ok) {
      await db.from("job_messages").update({ wa_status: "sent", wa_id: r.id }).eq("id", m.id);
      result.chats++;
    } else {
      console.error("chat send", r.error);
      await db.from("job_messages").update({ wa_status: "failed" }).eq("id", m.id);
      result.failed++;
    }
  }
  return result;
}
