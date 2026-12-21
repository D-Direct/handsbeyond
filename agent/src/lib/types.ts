export type Lang = "si" | "en";

export type AgentStatus = "applied" | "under_review" | "approved" | "paused" | "removed";
export type BookingStatus =
  | "requested" | "offered" | "awaiting_customer" | "confirmed" | "on_the_way"
  | "in_progress" | "done" | "closed" | "disputed" | "cancelled" | "no_agent_found";
export type OfferResponse = "waiting" | "accepted" | "declined" | "counter_offer" | "quote" | "no_reply" | "withdrawn";

export type Profile = { id: string; role: string; display_name: string | null; phone: string | null; email: string | null; app_language: string };

export type Agent = {
  id: string; profile_id: string; full_name: string; phone: string; photo_path: string | null;
  languages: string[]; status: AgentStatus; available: boolean; rating_avg: number | null; rating_count: number;
  /** Service Partner (company) this agent works for; blank = independent. */
  partner_id: string | null; partner_role: "staff" | "manager" | null;
};

/** A member of my company's team (partner_team()). */
export type TeamMember = {
  agent_id: string; full_name: string; phone: string; partner_role: "staff" | "manager";
  status: AgentStatus; available: boolean; is_me: boolean; open_jobs: number;
};

/** A job of my company (partner_jobs()). */
export type CompanyJob = {
  booking_id: string; reference: string; status: BookingStatus; task_name_en: string; task_name_si: string | null;
  scheduled_start: string; town_name: string | null; district_name: string | null; agent_id: string | null; agent_name: string | null;
};

/**
 * Can this agent use the job screens? Independent agents need admin approval.
 * Service Partner staff are screened by their company, so they can work
 * unless the team has paused or removed them.
 */
/**
 * Service Partner staff and managers don't see money in the app: the company
 * is paid by Hands Beyond, and pays its own people.
 */
export function seesMoney(a: Pick<Agent, "partner_id"> | null | undefined): boolean {
  return !a?.partner_id;
}

export function canWork(a: Pick<Agent, "status" | "partner_id"> | null | undefined): boolean {
  if (!a) return false;
  if (a.partner_id) return a.status !== "paused" && a.status !== "removed";
  return a.status === "approved";
}

export type Task = {
  id: number; group_id: number; slug: string; name_en: string; name_si: string | null;
  summary: string | null; needs_approval: boolean; assignment: "coordinator" | "open_pool";
  nobody_home_wait_minutes: number | null; status: string; sort_order: number;
};
export type TaskGroup = { id: number; name_en: string; name_si: string | null; sort_order: number };
export type District = { id: number; name_en: string; name_si: string | null; sort_order: number };
export type Town = { id: number; district_id: number; name_en: string; name_si: string | null };

export type MyJob = {
  booking_id: string; reference: string; status: BookingStatus;
  task_id: number; task_name_en: string; task_name_si: string | null;
  town_name: string | null; district_name: string | null;
  scheduled_start: string; scheduled_end: string | null; duration_text: string | null;
  scope: string | null; notes: string | null; is_urgent: boolean;
  receiving_party_first_name: string | null;
  offer_id: string | null; offer_response: OfferResponse | null; reply_by: string | null;
  proposed_amount: number | null;
  agent_price: number; commission_pct: number; you_earn: number;
  counter_offer_max_ratio: number | null; is_mine: boolean;
};

export type OpenJob = {
  booking_id: string; reference: string; task_id: number; task_name_en: string; task_name_si: string | null;
  town_name: string | null; district_name: string | null;
  scheduled_start: string; scheduled_end: string | null; duration_text: string | null;
  scope: string | null; is_urgent: boolean; agent_price: number; commission_pct: number; you_earn: number;
};

export type JobDetails = {
  reference: string; scheduled_start: string; address_line: string | null; landmarks: string | null;
  lat: number | null; lng: number | null; receiving_party_name: string | null;
  receiving_party_phone: string | null; door_code: string | null;
};
