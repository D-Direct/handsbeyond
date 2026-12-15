import { db } from "./supabase";

/** "2026-12-20T10:00" typed as Sri Lanka time -> a full date-time for the database. */
export const sriLankaTime = (v: string) => new Date(`${v}:00+05:30`).toISOString();

/** Now in Sri Lanka, as the earliest date the picker allows. */
export const minDate = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 16);

/**
 * Saves a booking request (table `bookings`, status "requested") and returns
 * its reference, e.g. "HB-000012". The id is made here because the database
 * only lets a customer read a booking back once it has been saved.
 */
export async function saveRequest(r: {
  customerId: string;
  userId: string;
  taskId: number;
  partyId: string | null;
  placeId: string | null;
  /** Sri Lanka time from a date-time box, e.g. "2026-12-20T10:00". */
  when: string;
  notes: string | null;
  urgent?: boolean;
}): Promise<string> {
  const id = crypto.randomUUID();
  const { error } = await db()
    .from("bookings")
    .insert({
      id,
      customer_id: r.customerId,
      task_id: r.taskId,
      receiving_party_id: r.partyId,
      place_id: r.placeId,
      scheduled_start: sriLankaTime(r.when),
      is_urgent: !!r.urgent,
      notes: r.notes,
      created_by: r.userId,
    });
  if (error) throw error;
  const saved = await db().from("bookings").select("reference").eq("id", id).maybeSingle();
  return (saved.data?.reference as string | undefined) ?? "";
}
