"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, errorText } from "@/lib/supabase";
import { useLang, type TKey } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { uploadFile } from "@/lib/files";
import { seesMoney } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Button, Card, Field, LangSwitch, Loading, Notice, Screen, Steps, Tag, useGuard } from "@/components/ui";

type Doc = { id: string; doc_type: string; notes: string | null; check_result: string; created_at: string };
type Slot = { type: "nic" | "police_clearance" | "reference"; note: string | null; label: TKey; sub?: TKey };

const SLOTS: Slot[] = [
  { type: "nic", note: "front", label: "nicFront" },
  { type: "nic", note: "back", label: "nicBack" },
  { type: "police_clearance", note: null, label: "police", sub: "policeSub" },
  { type: "reference", note: null, label: "reference" },
];

export default function JoinDocuments() {
  const ok = useGuard("agent");
  const { t } = useLang();
  const { agent, session } = useSession();
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [bankId, setBankId] = useState<string | null>(null);
  const [bank, setBank] = useState({ bank_name: "", branch: "", account_name: "", account_number: "" });
  const [loaded, setLoaded] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!ok || !agent || loaded) return;
    (async () => {
      const [d, b] = await Promise.all([
        supabase.from("agent_documents").select("id, doc_type, notes, check_result, created_at").eq("agent_id", agent.id).order("created_at", { ascending: false }),
        supabase.from("agent_bank_accounts").select("id, bank_name, branch, account_name, account_number").eq("agent_id", agent.id).eq("is_current", true).maybeSingle(),
      ]);
      setDocs((d.data as Doc[]) || []);
      if (b.data) {
        setBankId(b.data.id as string);
        setBank({ bank_name: b.data.bank_name || "", branch: b.data.branch || "", account_name: b.data.account_name || "", account_number: b.data.account_number || "" });
      } else {
        setBank((x) => ({ ...x, account_name: agent.full_name }));
      }
      setLoaded(true);
    })();
  }, [ok, agent, loaded]);

  if (!ok || !loaded || !agent || !session) return <Loading />;

  const slotKey = (s: Slot) => s.type + (s.note || "");
  const latest = (s: Slot) => docs.find((d) => d.doc_type === s.type && (s.note === null || d.notes === s.note));

  async function onFile(s: Slot, e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !agent || !session) return;
    setUploading(slotKey(s));
    setErr("");
    try {
      const path = await uploadFile("agent-files", `${session.user.id}/docs`, slotKey(s), f);
      const { data, error } = await supabase.from("agent_documents")
        .insert({ agent_id: agent.id, doc_type: s.type, file_path: path, notes: s.note })
        .select("id, doc_type, notes, check_result, created_at").single();
      if (error) throw error;
      setDocs((d) => [data as Doc, ...d]);
    } catch (x) {
      setErr(errorText(x));
    }
    setUploading(null);
  }

  async function submit() {
    if (!agent) return;
    setErr("");
    const filled = bank.bank_name.trim() && bank.account_name.trim() && bank.account_number.trim();
    setBusy(true);
    try {
      if (filled) {
        const row = { bank_name: bank.bank_name.trim(), branch: bank.branch.trim() || null, account_name: bank.account_name.trim(), account_number: bank.account_number.trim() };
        const { error } = bankId
          ? await supabase.from("agent_bank_accounts").update(row).eq("id", bankId)
          : await supabase.from("agent_bank_accounts").insert({ ...row, agent_id: agent.id, is_current: true });
        if (error) throw error;
      }
      router.push(agent.status === "approved" ? "/profile/" : "/status/");
    } catch (x) {
      setErr(errorText(x));
      setBusy(false);
    }
  }

  const set = (k: keyof typeof bank) => (e: React.ChangeEvent<HTMLInputElement>) => setBank((b) => ({ ...b, [k]: e.target.value }));

  return (
    <Screen title={t("docsTitle")} back="/join/areas/" right={<LangSwitch />}
      footer={<Button busy={busy} onClick={submit}>{agent.status === "approved" ? t("save") : t("submit")}</Button>}>
      <Steps n={4} />
      <p className="text-sm text-muted">{t("docsHelp")}</p>
      {SLOTS.map((s) => {
        const d = latest(s);
        const k = slotKey(s);
        return (
          <label key={k} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5">
            <span className="text-pine"><Icon name="doc" /></span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">{t(s.label)}</span>
              {s.sub && <span className="block text-[13px] text-muted">{t(s.sub)}</span>}
            </span>
            {uploading === k ? <Tag kind="grey">{t("saving")}</Tag>
              : d ? <Tag kind="green">{t("uploaded")}</Tag>
              : <span className="rounded-lg bg-pine px-2.5 py-1 text-xs font-semibold text-white">{t("upload")}</span>}
            <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => onFile(s, e)} aria-label={t(s.label)} />
          </label>
        );
      })}
      {seesMoney(agent) && <Card className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5"><span className="text-pine"><Icon name="bank" /></span><h2 className="text-[17px] font-bold">{t("bankTitle")}</h2></div>
        <p className="text-[13px] text-muted">{t("bankHelp")}</p>
        <Field id="bank" label={t("bankName")} placeholder="Bank of Ceylon" value={bank.bank_name} onChange={set("bank_name")} />
        <Field id="branch" label={t("branch")} value={bank.branch} onChange={set("branch")} />
        <Field id="accname" label={t("accountName")} value={bank.account_name} onChange={set("account_name")} />
        <Field id="accno" label={t("accountNumber")} inputMode="numeric" value={bank.account_number} onChange={set("account_number")} />
      </Card>}
      {err && <Notice kind="error">{err}</Notice>}
    </Screen>
  );
}
