"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { uploadFile, getLocation } from "@/lib/files";
import { Icon } from "@/components/Icon";
import { Button, Field, Notice, Screen, useGuard, useQueryParam } from "@/components/ui";

export default function AddReceipt() {
  const ok = useGuard("approved");
  const id = useQueryParam("id");
  const { t } = useLang();
  const { agent, session } = useSession();
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [shop, setShop] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    if (!id || !agent || !session) return;
    const v = Number(amount.replace(/[^\d.]/g, ""));
    if (!file) return setErr(t("receiptPhoto"));
    if (!v) return setErr(t("amount"));
    setBusy(true);
    setErr("");
    try {
      const loc = await getLocation();
      const path = await uploadFile("job-photos", id, "receipt", file);
      const p = await supabase.from("booking_photos").insert({ booking_id: id, uploaded_by: session.user.id, kind: "receipt", file_path: path, lat: loc?.lat ?? null, lng: loc?.lng ?? null });
      if (p.error) throw p.error;
      const r = await supabase.from("receipts").insert({ booking_id: id, agent_id: agent.id, amount: v, shop_name: shop.trim() || null, photo_path: path });
      if (r.error) throw r.error;
      router.push(`/job/?id=${id}`);
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  }

  return (
    <Screen title={t("receiptTitle")} back={`/job/?id=${id || ""}`} footer={<Button busy={busy} disabled={!ok} onClick={save}>{t("saveReceipt")}</Button>}>
      <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-pine bg-mint font-semibold text-pine">
        <Icon name="cam" size={26} />
        {file ? file.name : t("receiptPhoto")}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <Field id="shop" label={t("shop")} value={shop} onChange={(e) => setShop(e.target.value)} />
      <Field id="amount" label={t("amount")} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
