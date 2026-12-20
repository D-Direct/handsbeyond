"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLang, type TKey } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { signInUrl } from "@/lib/website";
import { fileUrl } from "@/lib/files";
import { Icon, type IconName } from "@/components/Icon";
import { Card, Loading, Screen, Tag, useGuard } from "@/components/ui";
import { canWork } from "@/lib/types";

export default function Profile() {
  const ok = useGuard("agent");
  const { t, lang, setLang } = useLang();
  const { agent, session, signOut } = useSession();
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (agent?.photo_path) fileUrl("agent-files", agent.photo_path).then(setPhoto);
  }, [agent?.photo_path]);

  if (!ok || !agent) return <Screen title={t("profile")} tabs><Loading /></Screen>;

  async function changeLang(l: "si" | "en") {
    setLang(l);
    if (session) await supabase.from("profiles").update({ app_language: l }).eq("id", session.user.id);
  }

  const links: { href: string; label: TKey; icon: IconName }[] = [
    { href: "/join/profile/", label: "editProfile", icon: "user" },
    { href: "/join/tasks/", label: "editTasks", icon: "jobs" },
    { href: "/join/areas/", label: "editAreas", icon: "pin" },
    { href: "/join/documents/", label: "editDocs", icon: "doc" },
    ...(agent.partner_role === "manager" ? [{ href: "/team/", label: "myCompany" as TKey, icon: "user" as IconName }] : []),
  ];

  return (
    <Screen title={t("profile")} tabs={canWork(agent)} back={canWork(agent) ? undefined : "/status/"}>
      <Card className="flex items-center gap-3.5">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-mint">
          {/* eslint-disable-next-line @next/next/no-img-element -- a private, short-lived photo link */}
          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-pine"><Icon name="user" size={28} /></span>}
        </div>
        <div className="flex-1">
          <div className="text-lg font-bold">{agent.full_name}</div>
          <div className="text-sm text-muted">{agent.phone}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Tag kind={agent.status === "approved" ? "green" : "sand"}>{t(`status_${agent.status}` as TKey)}</Tag>
            <span className="text-xs text-muted">{agent.rating_count ? `${t("rating")}: ${Number(agent.rating_avg).toFixed(1)} / 5 (${agent.rating_count})` : t("noRatings")}</span>
          </div>
        </div>
      </Card>
      <Card className="px-4 py-1">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="flex min-h-13 items-center gap-3 border-b border-line last:border-0">
            <span className="text-pine"><Icon name={l.icon} /></span>
            <span className="flex-1 font-semibold">{t(l.label)}</span>
            <Icon name="chev" size={18} className="text-muted" />
          </Link>
        ))}
      </Card>
      <Card className="flex flex-col gap-2.5">
        <h2 className="text-[15px] font-bold">{t("appLanguage")}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {(["si", "en"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => changeLang(l)}
              className={`min-h-12 rounded-full border ${lang === l ? "border-pine bg-mint font-semibold text-forest" : "border-edge bg-white"}`}>
              {l === "si" ? "සිංහල" : "English"}
            </button>
          ))}
        </div>
      </Card>
      <button type="button" onClick={async () => { await signOut(); window.location.replace(signInUrl(true)); }}
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white font-semibold text-ember">
        <Icon name="out" size={20} />{t("logOut")}
      </button>
    </Screen>
  );
}
