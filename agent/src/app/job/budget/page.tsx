"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useJob } from "@/lib/job";
import { uploadFile } from "@/lib/files";
import { money } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Button, Card, Field, Loading, Notice, Row, Screen, TextArea, useGuard, useQueryParam } from "@/components/ui";

export default function RequestBudget() {
  const ok = useGuard("approved");
  const id = useQueryParam("id");
  const { t } = useLang();
  const { agent } = useSession();
  const router = useRouter();
  const { data } = useJob(ok ? id : null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!ok || !data || !agent) return <Screen title={t("budgetTitle")} back={`/job/?id=${id || ""}`}><Loading /></Screen>;
  const spent = data.receipts.reduce((s, r) => s + Number(r.amount), 0);

  async function send() {
    if (!id || !agent) return;
    const v = Number(amount.replace(/[^\d.]/g, ""));
    if (!v) return setErr(t("extraAmount"));
    if (!note.trim()) return setErr(t("whatFor"));
    setBusy(true);
    setErr("");
    try {
      const photo_path = file ? await uploadFile("job-photos", id, "budget", file) : null;
      const { error } = await supabase.from("budget_requests").insert({ booking_id: id, agent_id: agent.id, amount: v, note: note.trim(), photo_path });
      if (error) throw error;
      router.push(`/job/?id=${id}`);
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  }

  return (
    <Screen title={t("budgetTitle")} back={`/job/?id=${id}`} footer={<Button busy={busy} onClick={send}>{t("sendRequest")}</Button>}>
      <p className="text-sm text-muted">{t("budgetHelp")}</p>
      <Card>
        <Row k={t("budgetApproved")} v={money(data.itemBudget)} />
        <Row k={t("spentSoFar")} v={money(spent)} />
      </Card>
      <Field id="amount" label={t("extraAmount")} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <TextArea id="why" label={t("whatFor")} value={note} onChange={(e) => setNote(e.target.value)} />
      <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-pine bg-white font-semibold text-pine">
        <Icon name="cam" size={20} />{file ? file.name : t("addPhotoOpt")}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <Notice kind="warn">{t("budgetDeclinedNote")}</Notice>
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
