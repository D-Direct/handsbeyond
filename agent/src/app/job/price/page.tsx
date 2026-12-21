"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, type TKey } from "@/lib/i18n";
import { useJob } from "@/lib/job";
import { useSession } from "@/lib/session";
import { seesMoney } from "@/lib/types";
import { money } from "@/lib/format";
import { Button, Card, Chip, Field, Loading, Notice, Row, Screen, TextArea, labelCls, useGuard, useQueryParam } from "@/components/ui";

const REASONS: TKey[] = ["reasonFar", "reasonMore", "reasonHours", "reasonOther"];

export default function SuggestPrice() {
  const ok = useGuard("approved");
  const id = useQueryParam("id");
  const { t } = useLang();
  const router = useRouter();
  const { data } = useJob(ok ? id : null);
  const { agent } = useSession();
  const [amount, setAmount] = useState("");
  const [why, setWhy] = useState<TKey>("reasonFar");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!ok || !data) return <Screen title={t("priceTitle")} back={`/job/?id=${id || ""}`}><Loading /></Screen>;
  const j = data.job;
  if (!j || !j.offer_id || j.offer_response !== "waiting" || !seesMoney(agent)) {
    return <Screen title={t("priceTitle")} back={`/job/?id=${id}`}><Notice kind="warn">{t("taken")}</Notice></Screen>;
  }
  const max = j.counter_offer_max_ratio ? Math.round(j.agent_price * j.counter_offer_max_ratio) : null;

  async function send() {
    const v = Number(amount.replace(/[^\d.]/g, ""));
    if (!v) return setErr(t("yourPrice"));
    setBusy(true);
    setErr("");
    const { error } = await supabase.rpc("agent_reply_offer", {
      p_offer: j!.offer_id, p_response: "counter_offer", p_amount: v, p_reason: [t(why), note.trim()].filter(Boolean).join(": "),
    });
    if (error) {
      setErr(errorText(error));
      setBusy(false);
      return;
    }
    router.push(`/job/?id=${id}`);
  }

  return (
    <Screen title={t("priceTitle")} back={`/job/?id=${id}`} footer={<Button busy={busy} onClick={send}>{t("sendPrice")}</Button>}>
      <p className="text-sm text-muted">{t("priceHelp")}</p>
      <Card>
        <Row k={t("offeredPrice")} v={money(j.agent_price)} />
        <Row k={t("mostYouCanAsk")} v={max ? money(max) : t("noLimit")} />
      </Card>
      <Field id="amount" label={t("yourPrice")} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <div>
        <span className={labelCls}>{t("reason")}</span>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => <Chip key={r} on={why === r} onClick={() => setWhy(r)}>{t(r)}</Chip>)}
        </div>
      </div>
      <TextArea id="note" label={t("noteToCustomer")} value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
