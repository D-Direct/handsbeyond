"use client";

import { useEffect, useState } from "react";
import { supabase, supportPhone } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { when } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Card, Loading, Screen, useGuard } from "@/components/ui";

type Note = { id: number; template: string; booking_id: string | null; created_at: string };

/** Turns a message template name such as "job_offer" into "Job offer". */
const pretty = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/_/g, " ");

export default function Messages() {
  const ok = useGuard("approved");
  const { t, lang } = useLang();
  const { session } = useSession();
  const [notes, setNotes] = useState<Note[] | null>(null);

  useEffect(() => {
    if (!ok || !session) return;
    supabase.from("notifications").select("id, template, booking_id, created_at").eq("profile_id", session.user.id)
      .order("created_at", { ascending: false }).limit(30)
      .then(({ data }) => setNotes((data as Note[]) || []));
  }, [ok, session]);

  if (!ok || notes === null) return <Screen title={t("messages")} tabs><Loading /></Screen>;
  const wa = supportPhone ? `https://wa.me/${supportPhone.replace(/[^\d]/g, "")}` : null;

  return (
    <Screen title={t("messages")} tabs>
      {supportPhone && (
        <Card className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint text-pine"><Icon name="msg" /></span>
            <div><div className="font-bold">{t("chatCoordinator")}</div><div className="text-[13px] text-muted">{t("chatSub")}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <a href={`tel:${supportPhone}`} className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-pine font-semibold text-pine"><Icon name="phone" size={18} />{t("call")}</a>
            {wa && <a href={wa} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center rounded-2xl bg-pine font-semibold text-white">WhatsApp</a>}
          </div>
        </Card>
      )}
      <Card className="px-4 py-1">
        <h2 className="pt-2.5 pb-1 text-[17px] font-bold">{t("updates")}</h2>
        {notes.length === 0 && <p className="py-3 text-sm text-muted">{t("noUpdates")}</p>}
        {notes.map((n) => {
          const body = (
            <>
              <div className="flex-1 font-semibold">{pretty(n.template)}</div>
              <span className="text-xs whitespace-nowrap text-muted">{when(n.created_at, lang)}</span>
            </>
          );
          return n.booking_id ? (
            <a key={n.id} href={`/job/?id=${n.booking_id}`} className="flex items-start gap-3 border-b border-line py-3 last:border-0">{body}</a>
          ) : (
            <div key={n.id} className="flex items-start gap-3 border-b border-line py-3 last:border-0">{body}</div>
          );
        })}
      </Card>
      <p className="text-center text-[13px] text-muted">{t("alsoBySms")}</p>
    </Screen>
  );
}
