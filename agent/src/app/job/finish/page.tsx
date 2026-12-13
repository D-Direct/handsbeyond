"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useJob } from "@/lib/job";
import { uploadFile, getLocation } from "@/lib/files";
import { money } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Button, Card, Loading, Notice, Row, Screen, TextArea, labelCls, useGuard, useQueryParam } from "@/components/ui";

export default function FinishJob() {
  const ok = useGuard("approved");
  const id = useQueryParam("id");
  const { t } = useLang();
  const { agent, session } = useSession();
  const router = useRouter();
  const { data, reload } = useJob(ok ? id : null);
  const [notes, setNotes] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show notes saved earlier, once loaded
    if (data?.report?.notes && !notes) setNotes(data.report.notes);
  }, [data, notes]);

  if (!ok || !data || !agent || !session) return <Screen title={t("finishTitle")} back={`/job/?id=${id || ""}`}><Loading /></Screen>;
  const finishCount = data.photos.filter((p) => p.kind === "finish").length;

  async function addPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !id || !session) return;
    setBusy("photo");
    setErr("");
    try {
      const loc = await getLocation();
      const path = await uploadFile("job-photos", id, "finish", f);
      const { error } = await supabase.from("booking_photos").insert({ booking_id: id, uploaded_by: session.user.id, kind: "finish", file_path: path, lat: loc?.lat ?? null, lng: loc?.lng ?? null });
      if (error) throw error;
      setPreviews((p) => [...p, URL.createObjectURL(f)]);
      await reload();
    } catch (x) {
      setErr(errorText(x));
    }
    setBusy(null);
  }

  async function done() {
    if (!id || !agent) return;
    if (finishCount < 2) return setErr(t("needTwoPhotos"));
    setBusy("done");
    setErr("");
    try {
      const r = await supabase.from("visit_reports").upsert({ booking_id: id, agent_id: agent.id, notes: notes.trim() || null, finished_at: new Date().toISOString() });
      if (r.error) throw r.error;
      const loc = await getLocation();
      const ev = await supabase.from("booking_events").insert({ booking_id: id, agent_id: agent.id, event: "finished", lat: loc?.lat ?? null, lng: loc?.lng ?? null });
      if (ev.error) throw ev.error;
      const s = await supabase.rpc("set_booking_status", { p_booking: id, p_to: "done", p_reason: null });
      if (s.error) throw s.error;
      router.push(`/job/?id=${id}`);
    } catch (x) {
      setErr(errorText(x));
      setBusy(null);
    }
  }

  return (
    <Screen title={t("finishTitle")} back={`/job/?id=${id}`} footer={<Button busy={busy === "done"} onClick={done}>{t("done")}</Button>}>
      <div>
        <span className={labelCls}>{t("finishPhotos")}</span>
        <div className="grid grid-cols-3 gap-2.5">
          {previews.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- local preview of a photo just taken
            <img key={src} src={src} alt={`${t("photos")} ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
          ))}
          {Array.from({ length: Math.max(0, finishCount - previews.length) }).map((_, i) => (
            <div key={i} className="flex aspect-square items-center justify-center rounded-xl bg-mint text-pine"><Icon name="check" /></div>
          ))}
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-pine bg-mint text-xs font-semibold text-pine">
            <Icon name="cam" />{busy === "photo" ? t("saving") : t("addMore")}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={addPhoto} />
          </label>
        </div>
      </div>
      <TextArea id="notes" label={t("notesForCustomer")} value={notes} onChange={(e) => setNotes(e.target.value)} />
      {data.receipts.length > 0 && (
        <Card>
          <h2 className="mb-1 text-[15px] font-bold">{t("receipts")}</h2>
          {data.receipts.map((r) => <Row key={r.id} k={r.shop_name || "—"} v={money(r.amount)} />)}
        </Card>
      )}
      <p className="text-[13px] text-muted">{t("doneNote")}</p>
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
