import { supabase } from "./supabase";
import type { Agent, Booking, ServicePartner } from "./types";

const BOOKING_FIELDS = `
  id, reference, status, scheduled_start, scheduled_end, is_urgent, notes, scope, agent_id, task_id, created_at, cancelled_reason, follow_up_status, follow_up_note,
  total_price, done_at,
  tasks ( id, name_en, offer_reply_minutes, sample_price, price_unit ),
  customers ( full_name, email, phone, country ),
  receiving_parties ( full_name, relationship, phone, preferred_language, notes ),
  places ( label, address_line, lat, lng, landmarks, town_id, district_id, towns ( name_en, district_id ), districts ( name_en ) ),
  agents ( full_name, phone ),
  service_partners ( name ),
  booking_offers ( id, agent_id, sent_at, reply_by, response, responded_at, proposed_amount, reason, agents ( full_name ) )
`;

export async function loadBookings(): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_FIELDS)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data as unknown as Booking[]) || [];
}

const AGENT_FIELDS = `
  id, profile_id, full_name, phone, status, available, languages, home_lat, home_lng, rating_avg, rating_count, created_at,
  partner_id, partner_role, service_partners ( name, status ),
  profiles!agents_profile_id_fkey ( email ),
  agent_tasks ( task_id, approval_status, tasks ( name_en ) ),
  agent_areas ( district_id, town_id, districts ( name_en ), towns ( name_en ) )
`;

export async function loadAgents(): Promise<Agent[]> {
  const { data, error } = await supabase.from("agents").select(AGENT_FIELDS).order("full_name");
  if (error) throw error;
  return (data as unknown as Agent[]) || [];
}

/** People who left their details on the website to become an agent (table `interest`). */
export type AgentInterest = {
  id: number;
  created_at: string;
  name: string;
  email: string | null;
  phone: string | null;
  area: string | null;
  message: string | null;
  source_page: string | null;
};

export async function loadAgentInterest(): Promise<AgentInterest[]> {
  const { data, error } = await supabase
    .from("interest")
    .select("id, created_at, name, email, phone, area, message, source_page")
    .eq("role", "agent")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data as AgentInterest[]) || [];
}

/**
 * Can this agent be sent jobs? Independent agents need admin approval.
 * Service Partner staff are screened by their company, so admin approval is
 * optional for them (team decision, Dec 2026): any staff member who is not
 * paused or removed, in an approved company, can be sent jobs.
 */
export function canGetJobs(a: Agent) {
  if (!a.partner_id) return a.status === "approved";
  return a.service_partners?.status === "approved" && a.status !== "paused" && a.status !== "removed";
}

/** Does this agent do this task, and cover the job's place? */
export function fit(agent: Agent, b: Booking) {
  const doesTask = agent.agent_tasks.some((t) => t.task_id === b.task_id && t.approval_status === "approved");
  const p = b.places;
  const district = p ? p.district_id ?? p.towns?.district_id ?? null : null;
  const coversArea = !!p && agent.agent_areas.some((a) => a.district_id === district && (a.town_id == null || a.town_id === p.town_id));
  return { doesTask, coversArea };
}

/** Minutes an agent (or partner manager) has to answer an offer when the task sets no time. */
export const DEFAULT_REPLY_MINUTES = 120;

function replyByFor(b: Booking) {
  const mins = b.tasks?.offer_reply_minutes || DEFAULT_REPLY_MINUTES;
  return new Date(Date.now() + mins * 60000).toISOString();
}

/**
 * Sets the job price (LKR) the customer pays. Agents and partners see their
 * share of it in their offer, so it is set before the job is sent out.
 */
export async function setJobPrice(b: Booking, price: number) {
  if (!(price >= 0)) throw new Error("Enter the job price in LKR.");
  if (Number(b.total_price) === price) return;
  const { error } = await supabase.from("bookings").update({ total_price: price }).eq("id", b.id);
  if (error) throw error;
}

/** Moves a booked (not started) job to another agent. See supabase/admin_reassign.sql. */
export async function moveJob(b: Booking, agentId: string, reason: string) {
  const { error } = await supabase.rpc("admin_reassign", { p_booking: b.id, p_agent: agentId, p_reason: reason || null });
  if (error) throw error;
}

/** Closes a finished or disputed job by hand (it also closes by itself 48 hours after the visit). */
export async function closeJob(b: Booking, reason: string) {
  const { error } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "closed", p_reason: reason || "Closed by admin" });
  if (error) throw error;
}

/**
 * Sends the job to one agent. Any other waiting offer for this job is taken
 * back first, so only one agent is asked at a time. The job then shows in
 * that agent's app, where they accept or say no.
 */
export async function assignJob(b: Booking, agentId: string) {
  const others = b.booking_offers.filter((o) => o.response === "waiting" && o.agent_id !== agentId).map((o) => o.id);
  if (others.length) {
    const { error } = await supabase.from("booking_offers").update({ response: "withdrawn" }).in("id", others);
    if (error) throw error;
  }
  const replyBy = replyByFor(b);
  const { error } = await supabase.from("booking_offers").upsert(
    {
      booking_id: b.id, agent_id: agentId, sent_at: new Date().toISOString(), reply_by: replyBy,
      response: "waiting", responded_at: null, proposed_amount: null, reason: null,
    },
    { onConflict: "booking_id,agent_id" },
  );
  if (error) throw error;
  if (b.status !== "offered") {
    const { error: e2 } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "offered", p_reason: "Sent to an agent by admin" });
    if (e2) throw e2;
  }
}

/**
 * Sends the job to a Service Partner: the offer goes to each of the
 * company's managers, who accept it in the agent app and pick which staff
 * member goes (or decline it). The first manager to answer decides.
 */
export async function assignJobToPartner(b: Booking, managerIds: string[]) {
  if (!managerIds.length) throw new Error("This company has no manager yet. Make one of its team a manager in Partners.");
  const others = b.booking_offers.filter((o) => o.response === "waiting" && !managerIds.includes(o.agent_id)).map((o) => o.id);
  if (others.length) {
    const { error } = await supabase.from("booking_offers").update({ response: "withdrawn" }).in("id", others);
    if (error) throw error;
  }
  const replyBy = replyByFor(b);
  const { error } = await supabase.from("booking_offers").upsert(
    managerIds.map((agentId) => ({
      booking_id: b.id, agent_id: agentId, sent_at: new Date().toISOString(), reply_by: replyBy,
      response: "waiting", responded_at: null, proposed_amount: null, reason: null,
    })),
    { onConflict: "booking_id,agent_id" },
  );
  if (error) throw error;
  if (b.status !== "offered") {
    const { error: e2 } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "offered", p_reason: "Sent to a Service Partner by admin" });
    if (e2) throw e2;
  }
}

/** Takes back a waiting offer; the job goes back to "Needs an agent". */
export async function withdrawOffer(b: Booking, offerId: string) {
  const { error } = await supabase.from("booking_offers").update({ response: "withdrawn" }).eq("id", offerId);
  if (error) throw error;
  const stillWaiting = b.booking_offers.some((o) => o.id !== offerId && o.response === "waiting");
  if (b.status === "offered" && !stillWaiting) {
    const { error: e2 } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "requested", p_reason: "Offer taken back by admin" });
    if (e2) throw e2;
  }
}

/**
 * "Not available yet": no agent or partner covers this town and task. The
 * request is kept as an Opportunity for the team to follow up personally,
 * and the customer is told (no_agent_found message).
 */
export async function markNotAvailable(b: Booking, note: string) {
  const waiting = b.booking_offers.filter((o) => o.response === "waiting").map((o) => o.id);
  if (waiting.length) {
    const { error } = await supabase.from("booking_offers").update({ response: "withdrawn" }).in("id", waiting);
    if (error) throw error;
  }
  const { error } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "no_agent_found", p_reason: note || "Not available yet in this area" });
  if (error) throw error;
  // Keep the note where the Opportunity follow-up shows it.
  if (note.trim()) await saveFollowUp(b.id, "open", note.trim());
}

/** Saves the team's follow-up on an Opportunity. */
export async function saveFollowUp(id: string, follow_up_status: string, follow_up_note: string) {
  const { error } = await supabase.from("bookings").update({ follow_up_status, follow_up_note: follow_up_note || null }).eq("id", id);
  if (error) throw error;
}

/** An Opportunity we can now serve: back to "needs an agent". */
export async function reopenOpportunity(b: Booking) {
  const { error } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "requested", p_reason: "Agent now available: reopened by admin" });
  if (error) throw error;
  await saveFollowUp(b.id, "served_later", b.follow_up_note || "");
}

export async function cancelJob(b: Booking, reason: string) {
  const { error } = await supabase.rpc("set_booking_status", { p_booking: b.id, p_to: "cancelled", p_reason: reason || "Cancelled by admin" });
  if (error) throw error;
  const waiting = b.booking_offers.filter((o) => o.response === "waiting").map((o) => o.id);
  if (waiting.length) await supabase.from("booking_offers").update({ response: "withdrawn" }).in("id", waiting);
}

export async function setAgentStatus(agentId: string, status: Agent["status"], adminId: string) {
  const patch: Record<string, unknown> = { status };
  if (status === "approved") {
    patch.approved_at = new Date().toISOString();
    patch.approved_by = adminId;
  }
  const { error } = await supabase.from("agents").update(patch).eq("id", agentId);
  if (error) throw error;
}

export async function setAgentTask(agentId: string, taskId: number, approval: "approved" | "refused", adminId: string) {
  const { error } = await supabase
    .from("agent_tasks")
    .update({ approval_status: approval, approved_by: adminId })
    .eq("agent_id", agentId)
    .eq("task_id", taskId);
  if (error) throw error;
}

export type UserRow = {
  id: string;
  role: "customer" | "agent" | "coordinator" | "admin";
  display_name: string | null;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  customers: { full_name: string; phone: string | null; country: string | null } | null;
  agents: { full_name: string; phone: string; status: string } | null;
};

/** Every login, with its customer or agent details if it has them. */
export async function loadUsers(): Promise<UserRow[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select(`id, role, display_name, email, phone, is_active, created_at,
      customers ( full_name, phone, country ),
      agents!agents_profile_id_fkey ( full_name, phone, status )`)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ((data as unknown as (UserRow & { customers: unknown; agents: unknown })[]) || []).map((r) => ({
    ...r,
    // One-to-one links can come back as a list; keep the first.
    customers: (Array.isArray(r.customers) ? r.customers[0] : r.customers) ?? null,
    agents: (Array.isArray(r.agents) ? r.agents[0] : r.agents) ?? null,
  })) as UserRow[];
}

/** Only an admin can change these; the database checks it too. */
export async function updateUser(id: string, patch: Partial<Pick<UserRow, "role" | "is_active">>) {
  const { error } = await supabase.from("profiles").update(patch).eq("id", id);
  if (error) throw error;
}

/** Removes a test or dummy login and everything that belongs only to it. The database refuses if money is involved. */
/** Gives a login a new password straight away (no email). Testing-stage helper; see supabase/admin_set_password.sql. */
export async function setUserPassword(id: string, password: string) {
  const { error } = await supabase.rpc("admin_set_password", { p_user: id, p_password: password });
  if (error) throw error;
}

export async function deleteUser(id: string) {
  const { error } = await supabase.rpc("admin_delete_user", { p_user: id });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Areas (districts and towns). Admin only: the public website no longer lists
// them. Coverage status: not_covered | coming_soon | live.
// ---------------------------------------------------------------------------

export type CoverageStatus = "not_covered" | "coming_soon" | "live";
export type District = { id: number; name_en: string; province: string; sort_order: number };
export type Town = { id: number; district_id: number; name_en: string; coverage_status: CoverageStatus };
export type AgentArea = { agent_id: string; district_id: number; town_id: number | null; agents: { full_name: string; status: string } | null };

export async function loadAreas(): Promise<{ districts: District[]; towns: Town[]; agentAreas: AgentArea[] }> {
  const [d, t, a] = await Promise.all([
    supabase.from("districts").select("id, name_en, province, sort_order").order("sort_order").order("name_en"),
    supabase.from("towns").select("id, district_id, name_en, coverage_status").order("name_en"),
    supabase.from("agent_areas").select("agent_id, district_id, town_id, agents ( full_name, status )"),
  ]);
  if (d.error) throw d.error;
  if (t.error) throw t.error;
  if (a.error) throw a.error;
  return { districts: (d.data as District[]) || [], towns: (t.data as Town[]) || [], agentAreas: (a.data as unknown as AgentArea[]) || [] };
}

export async function setTownStatus(id: number, coverage_status: CoverageStatus) {
  const { error } = await supabase.from("towns").update({ coverage_status }).eq("id", id);
  if (error) throw error;
}

export async function addTown(district_id: number, name_en: string, coverage_status: CoverageStatus) {
  const { error } = await supabase.from("towns").insert({ district_id, name_en, coverage_status });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Service Partners: companies whose own staff do the jobs. Customers never
// see the company. See supabase/service_partners.sql.
// ---------------------------------------------------------------------------

export async function loadPartners(): Promise<ServicePartner[]> {
  const { data, error } = await supabase
    .from("service_partners")
    .select("*, service_partner_bank ( bank_name, branch, account_name, account_number )")
    .order("name");
  if (error) throw error;
  return (data as unknown as ServicePartner[]) || [];
}

export type PartnerInput = Omit<ServicePartner, "id" | "created_at" | "service_partner_bank">;
export type PartnerBankInput = NonNullable<ServicePartner["service_partner_bank"]>;

/** Adds or updates a partner and its bank details. Returns the partner id. */
export async function savePartner(id: string | null, p: PartnerInput, bank: PartnerBankInput): Promise<string> {
  let pid = id;
  if (pid) {
    const { error } = await supabase.from("service_partners").update({ ...p, updated_at: new Date().toISOString() }).eq("id", pid);
    if (error) throw error;
  } else {
    const { data, error } = await supabase.from("service_partners").insert(p).select("id").single();
    if (error) throw error;
    pid = (data as { id: string }).id;
  }
  const { error: e2 } = await supabase
    .from("service_partner_bank")
    .upsert({ partner_id: pid, ...bank, updated_at: new Date().toISOString() }, { onConflict: "partner_id" });
  if (e2) throw e2;
  return pid as string;
}

/** Puts an agent in a company (as staff or manager), or makes them independent again (partnerId null). */
export async function setAgentPartner(agentId: string, partnerId: string | null, role: "staff" | "manager" | null) {
  const { error } = await supabase
    .from("agents")
    .update({ partner_id: partnerId, partner_role: partnerId ? role ?? "staff" : null })
    .eq("id", agentId);
  if (error) throw error;
}

/** Number of jobs per partner (any status), for the Partners list. */
export async function loadPartnerJobCounts(): Promise<Record<string, number>> {
  const { data, error } = await supabase.from("bookings").select("partner_id").not("partner_id", "is", null);
  if (error) throw error;
  const out: Record<string, number> = {};
  for (const r of (data as { partner_id: string }[]) || []) out[r.partner_id] = (out[r.partner_id] || 0) + 1;
  return out;
}

/** One job on a partner's monthly statement (from agent_earnings). */
export type StatementLine = {
  id: string;
  agreed_price: number;
  commission_pct: number;
  commission_amount: number;
  tip: number;
  item_reimbursement: number;
  cancellation_share: number;
  adjustment: number;
  net_amount: number;
  status: string;
  agents: { full_name: string } | null;
  bookings: { reference: string; status: string; scheduled_start: string; done_at: string | null; tasks: { name_en: string } | null } | null;
};

/** A partner's jobs for one month (by visit date), with what Hands Beyond owes the company. */
export async function loadPartnerStatement(partnerId: string, month: string): Promise<StatementLine[]> {
  const [y, m] = month.split("-").map(Number);
  const from = new Date(Date.UTC(y, m - 1, 1)).toISOString();
  const to = new Date(Date.UTC(y, m, 1)).toISOString();
  const { data, error } = await supabase
    .from("agent_earnings")
    .select(`id, agreed_price, commission_pct, commission_amount, tip, item_reimbursement, cancellation_share, adjustment, net_amount, status,
      agents ( full_name ),
      bookings!inner ( reference, status, scheduled_start, done_at, tasks ( name_en ) )`)
    .eq("partner_id", partnerId)
    .gte("bookings.scheduled_start", from)
    .lt("bookings.scheduled_start", to);
  if (error) throw error;
  const rows = (data as unknown as StatementLine[]) || [];
  return rows.sort((a, b) => (a.bookings?.scheduled_start || "").localeCompare(b.bookings?.scheduled_start || ""));
}

// ---------------------------------------------------------------------------
// Alerts: SOS and "nobody home" reports from agents (table `issues`) and jobs
// where the customer said something isn't right (status disputed).
// ---------------------------------------------------------------------------

export type IssueRow = {
  id: string;
  booking_id: string | null;
  issue_type: string;
  description: string;
  status: string;
  outcome: string | null;
  created_at: string;
  resolved_at: string | null;
  bookings: { reference: string; status: string; tasks: { name_en: string } | null; agents: { full_name: string; phone: string } | null } | null;
};

export type DisputedJob = { id: string; reference: string; created_at: string; scheduled_start: string; tasks: { name_en: string } | null; customers: { full_name: string } | null };

export async function loadAlerts(): Promise<{ issues: IssueRow[]; disputed: DisputedJob[] }> {
  const [i, d] = await Promise.all([
    supabase
      .from("issues")
      .select("id, booking_id, issue_type, description, status, outcome, created_at, resolved_at, bookings ( reference, status, tasks ( name_en ), agents ( full_name, phone ) )")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("bookings").select("id, reference, created_at, scheduled_start, tasks ( name_en ), customers ( full_name )").eq("status", "disputed").order("scheduled_start"),
  ]);
  if (i.error) throw i.error;
  if (d.error) throw d.error;
  return { issues: (i.data as unknown as IssueRow[]) || [], disputed: (d.data as unknown as DisputedJob[]) || [] };
}

/** Number of things in Alerts that still need the team (for the menu badge). */
export async function countOpenAlerts(): Promise<number> {
  const [i, d] = await Promise.all([
    supabase.from("issues").select("id", { count: "exact", head: true }).neq("status", "resolved"),
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "disputed"),
  ]);
  return (i.count || 0) + (d.count || 0);
}

export async function resolveIssue(id: string, adminId: string, outcome: string) {
  const { error } = await supabase
    .from("issues")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: adminId, outcome: outcome || null })
    .eq("id", id);
  if (error) throw error;
}
