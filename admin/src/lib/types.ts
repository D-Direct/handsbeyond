export type BookingStatus =
  | "requested" | "offered" | "awaiting_customer" | "confirmed" | "on_the_way"
  | "in_progress" | "done" | "closed" | "disputed" | "cancelled" | "no_agent_found";

export type OfferResponse = "waiting" | "accepted" | "declined" | "counter_offer" | "quote" | "no_reply" | "withdrawn";

export type AgentStatus = "applied" | "under_review" | "approved" | "paused" | "removed";

export type Offer = {
  id: string;
  agent_id: string;
  sent_at: string;
  reply_by: string | null;
  response: OfferResponse;
  responded_at: string | null;
  proposed_amount: number | null;
  reason: string | null;
  agents: { full_name: string } | null;
};

export type Booking = {
  id: string;
  reference: string;
  status: BookingStatus;
  scheduled_start: string;
  scheduled_end: string | null;
  is_urgent: boolean;
  notes: string | null;
  scope: string | null;
  agent_id: string | null;
  task_id: number;
  created_at: string;
  cancelled_reason: string | null;
  /** Follow-up of a "Not available yet" request (Opportunity). */
  follow_up_status: FollowUp | null;
  follow_up_note: string | null;
  /** Job price in LKR that the customer pays (0 until admin sets it). */
  total_price: number;
  done_at: string | null;
  tasks: { id: number; name_en: string; offer_reply_minutes: number | null; sample_price: number | null; price_unit: string | null } | null;
  customers: { full_name: string; email: string | null; phone: string | null; country: string | null } | null;
  receiving_parties: { full_name: string; relationship: string | null; phone: string; preferred_language: string; notes: string | null } | null;
  places: {
    label: string; address_line: string; lat: number; lng: number; landmarks: string | null;
    town_id: number | null; district_id: number | null;
    towns: { name_en: string; district_id: number } | null;
    districts: { name_en: string } | null;
  } | null;
  agents: { full_name: string; phone: string } | null;
  /** Company responsible for the job (team only; customers never see it). */
  service_partners: { name: string } | null;
  booking_offers: Offer[];
};

export type Agent = {
  id: string;
  profile_id: string;
  full_name: string;
  phone: string;
  status: AgentStatus;
  available: boolean;
  languages: string[];
  home_lat: number | null;
  home_lng: number | null;
  rating_avg: number | null;
  rating_count: number;
  created_at: string;
  /** Service Partner this agent works for; blank = independent agent. */
  partner_id: string | null;
  partner_role: "staff" | "manager" | null;
  service_partners: { name: string; status: PartnerStatus } | null;
  profiles: { email: string | null } | null;
  agent_tasks: { task_id: number; approval_status: "pending" | "approved" | "refused"; tasks: { name_en: string } | null }[];
  agent_areas: { district_id: number; town_id: number | null; districts: { name_en: string } | null; towns: { name_en: string } | null }[];
};

export type PartnerStatus = "approved" | "paused" | "removed";

/** A company whose own staff do Hands Beyond jobs. Never shown to customers. */
export type ServicePartner = {
  id: string;
  name: string;
  registration_no: string | null;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  commission_pct: number | null;
  status: PartnerStatus;
  contract_date: string | null;
  notes: string | null;
  created_at: string;
  service_partner_bank: { bank_name: string | null; branch: string | null; account_name: string | null; account_number: string | null } | null;
};

export type FollowUp = "open" | "contacted" | "served_later" | "not_possible";
