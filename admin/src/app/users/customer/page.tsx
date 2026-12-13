"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell, Button, Check, Field, Loading, Notice, Section, Tag, inputCls, labelCls, useQueryParam } from "@/components/ui";
import { dateTime, mapLink, stage } from "@/lib/format";
import { supabase, errorText } from "@/lib/supabase";
import type { Booking } from "@/lib/types";

type Person = {
  id: string; full_name: string; relationship: string | null; phone: string | null; preferred_language: string;
  notes: string | null; consent_status: string; place_ids: string[];
};
type Place = {
  id: string; label: string; place_type: string; address_line: string | null; lat: number | string | null; lng: number | string | null; landmarks: string | null;
};
type Job = Pick<Booking, "id" | "reference" | "status" | "scheduled_start" | "booking_offers"> & { tasks: { name_en: string } | null };

const LANGS: Record<string, string> = { en: "English", si: "Sinhala", ta: "Tamil" };
const PLACE_TYPES: Record<string, string> = { home: "Home", rental: "Rental property", land: "Land / construction", hospital: "Hospital", other: "Other" };
const RELATIONSHIPS = ["Father", "Mother", "Grandparent", "Aunt", "Uncle", "Sibling", "Tenant", "Caretaker", "Other"];
const CONSENT: Record<string, string> = { not_asked: "Not asked yet", pending: "Asked, waiting", given: "Agreed", refused: "Said no" };

const toNum = (v: number | string | null) => (v === null || String(v).trim() === "" || isNaN(+v) ? null : +v);

const newPerson = (): Person => ({ id: "", full_name: "", relationship: "", phone: "", preferred_language: "si", notes: "", consent_status: "not_asked", place_ids: [] });
const newPlace = (): Place => ({ id: "", label: "", place_type: "home", address_line: "", lat: null, lng: null, landmarks: "" });

export default function CustomerDetailsPage() {
  return (
    <AdminShell>
      <CustomerDetails />
    </AdminShell>
  );
}

function CustomerDetails() {
  const profileId = useQueryParam("id");
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", country: "", marketing_consent: false });
  const [people, setPeople] = useState<Person[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [editPerson, setEditPerson] = useState<Person | null>(null);
  const [editPlace, setEditPlace] = useState<Place | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!profileId) return;
    const [p, c] = await Promise.all([
      supabase.from("profiles").select("email, display_name, phone").eq("id", profileId).maybeSingle(),
      supabase.from("customers").select("id, full_name, email, phone, country, marketing_consent").eq("profile_id", profileId).maybeSingle(),
    ]);
    const e = p.error || c.error;
    if (e) setErr(errorText(e));
    setLoginEmail(p.data?.email || "");
    const cu = c.data;
    setCustomerId(cu?.id || null);
    setForm({
      full_name: cu?.full_name || p.data?.display_name || "",
      email: cu?.email || p.data?.email || "",
      phone: cu?.phone || p.data?.phone || "",
      country: cu?.country || "",
      marketing_consent: !!cu?.marketing_consent,
    });
    if (cu?.id) {
      const [pr, pl, b] = await Promise.all([
        supabase.from("receiving_parties").select("id, full_name, relationship, phone, preferred_language, notes, consent_status, receiving_party_places(place_id)")
          .eq("customer_id", cu.id).is("archived_at", null).order("created_at"),
        supabase.from("places").select("id, label, place_type, address_line, lat, lng, landmarks").eq("customer_id", cu.id).is("archived_at", null).order("created_at"),
        supabase.from("bookings").select("id, reference, status, scheduled_start, tasks ( name_en ), booking_offers ( response )")
          .eq("customer_id", cu.id).order("created_at", { ascending: false }),
      ]);
      const e2 = pr.error || pl.error || b.error;
      if (e2) setErr(errorText(e2));
      type Row = Omit<Person, "place_ids"> & { receiving_party_places: { place_id: string }[] };
      setPeople(((pr.data as Row[]) || []).map(({ receiving_party_places, ...x }) => ({ ...x, place_ids: receiving_party_places.map((r) => r.place_id) })));
      setPlaces(((pl.data as Place[]) || []).map((x) => ({ ...x, lat: x.lat == null ? null : Number(x.lat), lng: x.lng == null ? null : Number(x.lng) })));
      setJobs((b.data as unknown as Job[]) || []);
    }
    setLoaded(true);
  }, [profileId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the database
    load();
  }, [load]);

  async function run(key: string, fn: () => Promise<void>, done = "Saved.") {
    setBusy(key);
    setErr("");
    setSaved((s) => ({ ...s, [key]: "" }));
    try {
      await fn();
      setSaved((s) => ({ ...s, [key]: done }));
      await load();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  const saveDetails = () =>
    run("details", async () => {
      if (!form.full_name.trim()) throw new Error("Please add a name.");
      const row = { full_name: form.full_name.trim(), email: form.email.trim() || null, phone: form.phone.trim() || null, country: form.country.trim() || null, marketing_consent: form.marketing_consent };
      const res = customerId
        ? await supabase.from("customers").update(row).eq("id", customerId)
        : await supabase.from("customers").insert({ ...row, profile_id: profileId });
      if (res.error) throw res.error;
    });

  const savePerson = (p: Person) =>
    run("people", async () => {
      if (!customerId) throw new Error("Save the customer details first.");
      if (!p.full_name.trim()) throw new Error("Please add the person's name.");
      const row = { full_name: p.full_name.trim(), relationship: p.relationship || null, phone: p.phone?.trim() || null, preferred_language: p.preferred_language, notes: p.notes?.trim() || null };
      let id = p.id;
      if (id) {
        const r = await supabase.from("receiving_parties").update(row).eq("id", id);
        if (r.error) throw r.error;
        const d = await supabase.from("receiving_party_places").delete().eq("receiving_party_id", id);
        if (d.error) throw d.error;
      } else {
        const r = await supabase.from("receiving_parties").insert({ ...row, customer_id: customerId }).select("id").single();
        if (r.error) throw r.error;
        id = r.data.id as string;
      }
      if (p.place_ids.length) {
        const r = await supabase.from("receiving_party_places").insert(p.place_ids.map((place_id) => ({ receiving_party_id: id, place_id })));
        if (r.error) throw r.error;
      }
      setEditPerson(null);
    });

  const savePlace = (p: Place) =>
    run("places", async () => {
      if (!customerId) throw new Error("Save the customer details first.");
      if (!p.label.trim()) throw new Error("Please give the place a name, for example \"Amma's house\".");
      const lat = toNum(p.lat), lng = toNum(p.lng);
      if ((p.lat !== null && p.lat !== "" && lat === null) || (p.lng !== null && p.lng !== "" && lng === null)) throw new Error("The map pin numbers don't look right.");
      const row = { label: p.label.trim(), place_type: p.place_type, address_line: p.address_line?.trim() || null, lat, lng, landmarks: p.landmarks?.trim() || null };
      const r = p.id
        ? await supabase.from("places").update(row).eq("id", p.id)
        : await supabase.from("places").insert({ ...row, customer_id: customerId });
      if (r.error) throw r.error;
      setEditPlace(null);
    });

  const archive = (table: "receiving_parties" | "places", id: string, key: string) =>
    run(key, async () => {
      const r = await supabase.from(table).update({ archived_at: new Date().toISOString() }).eq("id", id);
      if (r.error) throw r.error;
    }, "Removed.");

  if (profileId === undefined || (profileId && !loaded)) return err ? <Notice kind="error">{err}</Notice> : <Loading />;
  if (!profileId) return <Notice kind="error">No customer was picked. Go back to <Link href="/users/" className="underline">Users</Link>.</Notice>;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div>
        <Link href="/users/" className="text-sm font-semibold text-pine hover:underline">← Back to Users</Link>
        <h1 className="mt-1 font-serif text-3xl text-forest">{form.full_name || "Customer"}</h1>
        <p className="text-sm text-muted">Login: {loginEmail || "unknown"}. Changes here are what the customer sees on handsbeyond.com.</p>
      </div>

      {err && <Notice kind="error">{err}</Notice>}
      {!customerId && <Notice kind="warn">This login has no customer details yet. Fill them in and press Save to create them.</Notice>}

      <Section title="Customer details" onSave={saveDetails} busy={busy === "details"} saved={saved.details}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="c-name" label="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <Field id="c-email" label="Contact email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Field id="c-phone" label="Phone / WhatsApp" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Field id="c-country" label="Country they live in" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
        </div>
        <Check on={form.marketing_consent} onChange={(v) => setForm({ ...form, marketing_consent: v })}>Happy to get news and offers by email</Check>
      </Section>

      <Section title="Family (people receiving help)" hint="The people agents visit. Tick the places where each person usually is.">
        {saved.people && <span className="text-sm font-semibold text-forest">{saved.people}</span>}
        {people.length === 0 && !editPerson && <p className="text-sm text-muted">No people added yet.</p>}
        {people.map((p) =>
          editPerson?.id === p.id ? (
            <PersonForm key={p.id} value={editPerson} places={places} busy={busy === "people"} onChange={setEditPerson} onSave={() => savePerson(editPerson)} onCancel={() => setEditPerson(null)} />
          ) : (
            <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line p-3">
              <div className="text-sm">
                <div className="font-semibold">{p.full_name} {p.relationship && <span className="font-normal text-muted">({p.relationship})</span>}</div>
                <div className="text-muted">{[p.phone, LANGS[p.preferred_language] || p.preferred_language].filter(Boolean).join(" · ")}</div>
                <div className="text-muted">Places: {p.place_ids.map((id) => places.find((x) => x.id === id)?.label).filter(Boolean).join(", ") || "none"}</div>
                {p.notes && <div className="text-muted">Notes: {p.notes}</div>}
                <div className="mt-1"><Tag kind={p.consent_status === "given" ? "green" : "grey"}>Consent: {CONSENT[p.consent_status] || p.consent_status}</Tag></div>
              </div>
              <div className="flex gap-2">
                <Button kind="secondary" onClick={() => setEditPerson({ ...p })}>Edit</Button>
                <Button kind="plain" busy={busy === "rp" + p.id} onClick={() => archive("receiving_parties", p.id, "rp" + p.id)}>Remove</Button>
              </div>
            </div>
          ),
        )}
        {editPerson && !editPerson.id ? (
          <PersonForm value={editPerson} places={places} busy={busy === "people"} onChange={setEditPerson} onSave={() => savePerson(editPerson)} onCancel={() => setEditPerson(null)} />
        ) : (
          <div><Button kind="secondary" onClick={() => setEditPerson(newPerson())} disabled={!customerId}>Add a person</Button></div>
        )}
      </Section>

      <Section title="Places" hint="Homes, rentals, land or hospitals where agents go.">
        {saved.places && <span className="text-sm font-semibold text-forest">{saved.places}</span>}
        {places.length === 0 && !editPlace && <p className="text-sm text-muted">No places added yet.</p>}
        {places.map((p) =>
          editPlace?.id === p.id ? (
            <PlaceForm key={p.id} value={editPlace} busy={busy === "places"} onChange={setEditPlace} onSave={() => savePlace(editPlace)} onCancel={() => setEditPlace(null)} />
          ) : (
            <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line p-3">
              <div className="text-sm">
                <div className="font-semibold">{p.label} <span className="font-normal text-muted">({PLACE_TYPES[p.place_type] || p.place_type})</span></div>
                {p.address_line && <div className="text-muted">{p.address_line}</div>}
                {p.landmarks && <div className="text-muted">Landmarks: {p.landmarks}</div>}
                {typeof p.lat === "number" && typeof p.lng === "number" && (
                  <a href={mapLink(p.lat, p.lng)} target="_blank" rel="noreferrer" className="font-semibold text-pine hover:underline">Open map pin</a>
                )}
              </div>
              <div className="flex gap-2">
                <Button kind="secondary" onClick={() => setEditPlace({ ...p })}>Edit</Button>
                <Button kind="plain" busy={busy === "pl" + p.id} onClick={() => archive("places", p.id, "pl" + p.id)}>Remove</Button>
              </div>
            </div>
          ),
        )}
        {editPlace && !editPlace.id ? (
          <PlaceForm value={editPlace} busy={busy === "places"} onChange={setEditPlace} onSave={() => savePlace(editPlace)} onCancel={() => setEditPlace(null)} />
        ) : (
          <div><Button kind="secondary" onClick={() => setEditPlace(newPlace())} disabled={!customerId}>Add a place</Button></div>
        )}
      </Section>

      <Section title="Bookings" hint="Open a booking to assign or manage it on the Jobs page.">
        {jobs.length === 0 && <p className="text-sm text-muted">No bookings yet.</p>}
        {jobs.map((j) => {
          const st = stage({ ...j, booking_offers: j.booking_offers || [] } as Booking);
          return (
            <Link key={j.id} href={`/jobs/?job=${j.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm hover:border-leaf">
              <span><b>{j.tasks?.name_en || "Booking"}</b> <span className="text-muted">· {j.reference} · {dateTime(j.scheduled_start)}</span></span>
              <Tag kind={st.tone}>{st.label}</Tag>
            </Link>
          );
        })}
      </Section>
    </div>
  );
}

function PersonForm({ value, places, busy, onChange, onSave, onCancel }: {
  value: Person; places: Place[]; busy: boolean; onChange: (p: Person) => void; onSave: () => void; onCancel: () => void;
}) {
  const set = (k: Partial<Person>) => onChange({ ...value, ...k });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-pine/40 bg-mint/30 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="p-name" label="Full name" value={value.full_name} onChange={(e) => set({ full_name: e.target.value })} />
        <div>
          <label htmlFor="p-rel" className={labelCls}>Relationship</label>
          <select id="p-rel" className={inputCls} value={value.relationship || ""} onChange={(e) => set({ relationship: e.target.value })}>
            <option value="">Not set</option>
            {RELATIONSHIPS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <Field id="p-phone" label="Phone" value={value.phone || ""} onChange={(e) => set({ phone: e.target.value })} />
        <div>
          <label htmlFor="p-lang" className={labelCls}>Language</label>
          <select id="p-lang" className={inputCls} value={value.preferred_language} onChange={(e) => set({ preferred_language: e.target.value })}>
            {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <Field id="p-notes" label="Notes for agents" value={value.notes || ""} onChange={(e) => set({ notes: e.target.value })} />
      {places.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {places.map((pl) => (
            <Check key={pl.id} on={value.place_ids.includes(pl.id)}
              onChange={(on) => set({ place_ids: on ? [...value.place_ids, pl.id] : value.place_ids.filter((x) => x !== pl.id) })}>
              {pl.label}
            </Check>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Button busy={busy} onClick={onSave}>Save person</Button>
        <Button kind="plain" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

function PlaceForm({ value, busy, onChange, onSave, onCancel }: {
  value: Place; busy: boolean; onChange: (p: Place) => void; onSave: () => void; onCancel: () => void;
}) {
  const set = (k: Partial<Place>) => onChange({ ...value, ...k });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-pine/40 bg-mint/30 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="pl-label" label="Name of the place" placeholder="e.g. Amma's house" value={value.label} onChange={(e) => set({ label: e.target.value })} />
        <div>
          <label htmlFor="pl-type" className={labelCls}>Type</label>
          <select id="pl-type" className={inputCls} value={value.place_type} onChange={(e) => set({ place_type: e.target.value })}>
            {Object.entries(PLACE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <Field id="pl-addr" label="Address" value={value.address_line || ""} onChange={(e) => set({ address_line: e.target.value })} />
      <Field id="pl-land" label="Landmarks" value={value.landmarks || ""} onChange={(e) => set({ landmarks: e.target.value })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="pl-lat" label="Map pin latitude" inputMode="decimal" placeholder="e.g. 6.9271" value={value.lat ?? ""} onChange={(e) => set({ lat: e.target.value })} />
        <Field id="pl-lng" label="Map pin longitude" inputMode="decimal" placeholder="e.g. 79.8612" value={value.lng ?? ""} onChange={(e) => set({ lng: e.target.value })} />
      </div>
      <p className="text-xs text-muted">Tip: in Google Maps, long-press the spot and copy the two numbers shown.</p>
      <div className="flex gap-2">
        <Button busy={busy} onClick={onSave}>Save place</Button>
        <Button kind="plain" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
