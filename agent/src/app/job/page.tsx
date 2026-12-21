"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, errorText, supportPhone } from "@/lib/supabase";
import { useLang, pickName } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useJob } from "@/lib/job";
import { isLapsed } from "@/lib/jobs";
import { uploadFile, getLocation } from "@/lib/files";
import { money, when, time, timeLeft, distanceM, startsInMoreThan } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Button, ButtonLink, Card, Loading, Notice, Row, Screen, TextArea, useGuard, useQueryParam } from "@/components/ui";
import { seesMoney, type TeamMember } from "@/lib/types";

export default function JobPage() {
  const ok = useGuard("approved");
  const id = useQueryParam("id");
  const { t, lang } = useLang();
  const { session, agent } = useSession();
  const router = useRouter();
  const { data, err: loadErr, reload } = useJob(ok ? id : null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [reason, setReason] = useState("");
  const [sosOpen, setSosOpen] = useState(false);
  const [, setTick] = useState(0);
  const [earlyOk, setEarlyOk] = useState(false);
  const showMoney = seesMoney(agent);
  // Company managers pick which of their staff goes before accepting.
  const isManager = agent?.partner_role === "manager";
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [staff, setStaff] = useState("");
  useEffect(() => {
    if (!ok || !isManager) return;
    supabase.rpc("partner_team").then(({ data }) => setTeam((data as TeamMember[]) || []));
  }, [ok, isManager]);

  // Re-draw every 30 s so countdowns stay current.
  useEffect(() => {
    const i = window.setInterval(() => setTick((n) => n + 1), 30000);
    return () => window.clearInterval(i);
  }, []);

  if (!ok || !id || !data || !agent || !session) return <Screen title={t("jobs")} back="/jobs/"><Loading /></Screen>;
  const { job, openJob, details } = data;
  const base = job || openJob;
  if (!base) {
    return (
      <Screen title={t("jobs")} back="/jobs/">
        <Notice kind="warn">{loadErr || t("taken")}</Notice>
        <ButtonLink href="/jobs/" kind="secondary">{t("back")}</ButtonLink>
      </Screen>
    );
  }

  const name = pickName(lang, base.task_name_en, base.task_name_si);
  const place = [base.town_name, base.district_name].filter(Boolean).join(", ");

  async function run(key: string, fn: () => Promise<{ error: unknown } | void>, after?: () => void) {
    setBusy(key);
    setErr("");
    setMsg("");
    try {
      const r = await fn();
      if (r && r.error) throw r.error;
      after?.();
      await reload();
    } catch (x) {
      setErr(errorText(x));
    }
    setBusy(null);
  }

  const logEvent = async (event: string, extra: Record<string, unknown> = {}) => {
    const loc = await getLocation();
    const dist = loc && details?.lat && details?.lng ? distanceM(loc.lat, loc.lng, Number(details.lat), Number(details.lng)) : null;
    const { error } = await supabase.from("booking_events").insert({
      booking_id: id, agent_id: agent.id, event, lat: loc?.lat ?? null, lng: loc?.lng ?? null, distance_m: dist, ...extra,
    });
    if (error) throw error;
    return dist;
  };

  const setStatus = async (to: string, reasonText?: string) => {
    const { error } = await supabase.rpc("set_booking_status", { p_booking: id, p_to: to, p_reason: reasonText ?? null });
    if (error) throw error;
  };

  async function onStartPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !session || !agent) return;
    await run("photo", async () => {
      const loc = await getLocation();
      const path = await uploadFile("job-photos", id!, "start", f);
      const { error } = await supabase.from("booking_photos").insert({
        booking_id: id, uploaded_by: session.user.id, kind: "start", file_path: path, lat: loc?.lat ?? null, lng: loc?.lng ?? null,
      });
      if (error) throw error;
      const dist = await logEvent("arrived");
      if (dist !== null && dist > 300) setMsg(t("farFromAddress", { m: dist }));
    });
  }

  // ---------- Offer or open job ----------
  if (!job?.is_mine) {
    const j = base;
    const lapsed = isLapsed(job);
    const waiting = job?.offer_response === "waiting" && !lapsed;
    const countered = job?.offer_response === "counter_offer";
    const left = timeLeft(job?.reply_by);
    const fee = j.agent_price - j.you_earn;
    return (
      <Screen title={t("offerTitle")} back="/jobs/" footer={
        openJob ? (
          <Button busy={busy === "take"} onClick={() => run("take", async () => supabase.rpc("agent_take_open_job", { p_booking: id }), () => router.push(`/job/?id=${id}`))}>
            {t("takeJob")}
          </Button>
        ) : waiting ? (
          confirmDecline ? (
            <>
              <p className="text-center font-semibold">{t("declineConfirm")}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button kind="secondary" onClick={() => setConfirmDecline(false)}>{t("cancel")}</Button>
                <Button kind="danger" busy={busy === "decline"} onClick={() => run("decline", async () => supabase.rpc("agent_reply_offer", { p_offer: job!.offer_id, p_response: "declined" }), () => router.push("/jobs/"))}>
                  {t("decline")}
                </Button>
              </div>
            </>
          ) : (
            <>
              {isManager ? (
                <>
                  <label htmlFor="staff" className="text-sm font-semibold">{t("whoGoes")}</label>
                  <select id="staff" value={staff} onChange={(e) => setStaff(e.target.value)}
                    className="min-h-12 w-full rounded-xl border border-edge bg-white px-3 text-base">
                    <option value="">{t("pickPerson")}</option>
                    {team.map((m) => (
                      <option key={m.agent_id} value={m.agent_id}>
                        {m.full_name}{m.is_me ? ` (${t("me")})` : ""} · {t("activeJobs", { n: m.open_jobs })}
                      </option>
                    ))}
                  </select>
                  <Button disabled={!staff} busy={busy === "accept"}
                    onClick={() => run("accept", async () => supabase.rpc("partner_accept_offer", { p_offer: job!.offer_id, p_staff: staff }), () => router.push("/team/"))}>
                    {staff ? t("acceptSendTo", { name: team.find((m) => m.agent_id === staff)?.full_name ?? "" }) : t("acceptPickFirst")}
                  </Button>
                </>
              ) : (
                <Button busy={busy === "accept"} onClick={() => run("accept", async () => supabase.rpc("agent_reply_offer", { p_offer: job!.offer_id, p_response: "accepted" }))}>
                  {t("accept")}
                </Button>
              )}
              {showMoney ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <ButtonLink href={`/job/price/?id=${id}`} kind="secondary">{t("suggestPrice")}</ButtonLink>
                  <Button kind="danger" onClick={() => setConfirmDecline(true)}>{t("decline")}</Button>
                </div>
              ) : (
                <Button kind="danger" onClick={() => setConfirmDecline(true)}>{t("decline")}</Button>
              )}
            </>
          )
        ) : undefined
      }>
        {waiting && left && <Notice kind="warn">{t("replyWithin", { t: left })}</Notice>}
        {countered && <Notice kind="ok">{t("priceSent")}</Notice>}
        {lapsed && <Notice kind="warn">{t("timeUp")}</Notice>}
        {job && !waiting && !countered && !lapsed && <Notice kind="info">{job.offer_response === "declined" ? t("declined") : t("taken")}</Notice>}
        <Card>
          <h2 className="mb-3 text-[22px] font-bold">{name}</h2>
          <Row k={t("area")} v={place || "—"} />
          <Row k={t("whenLabel")} v={when(j.scheduled_start, lang)} />
          {j.duration_text && <Row k={t("timeNeeded")} v={j.duration_text} />}
          {job?.receiving_party_first_name && <Row k={t("visiting")} v={job.receiving_party_first_name} />}
          {j.scope && <p className="mt-3 text-[15px] leading-relaxed"><b>{t("whatToDo")}:</b> {j.scope}</p>}
          {job?.notes && <p className="mt-2 text-[15px] leading-relaxed"><b>{t("customerNote")}:</b> {job.notes}</p>}
          <p className="mt-2 text-[13px] text-muted">{t("afterConfirm")}</p>
        </Card>
        {showMoney && <Card>
          <Row k={t("jobPrice")} v={money(j.agent_price)} />
          <Row k={t("fee", { p: Number(j.commission_pct) })} v={"− " + money(fee)} />
          <Row k={t("youEarn")} v={money(countered && job?.proposed_amount ? job.proposed_amount * (1 - j.commission_pct / 100) : j.you_earn)} strong />
          <p className="mt-1.5 text-[13px] text-muted">{t("plusTips")}</p>
        </Card>}
        {(err || loadErr) && <Notice kind="error">{err || loadErr}</Notice>}
      </Screen>
    );
  }

  // ---------- My job ----------
  const j = job;
  const hasStartPhoto = data.photos.some((p) => p.kind === "start");
  const startedEvent = data.events.find((e) => e.event === "started");
  const nobody = [...data.events].reverse().find((e) => e.event === "nobody_home");
  const nobodyLeft = nobody ? timeLeft(new Date(new Date(nobody.created_at).getTime() + data.waitMinutes * 60000).toISOString()) : "";
  const spent = data.receipts.reduce((s, r) => s + Number(r.amount), 0);
  const mapUrl = details?.lat && details?.lng ? `https://www.google.com/maps/search/?api=1&query=${details.lat},${details.lng}` : null;

  if (["done", "closed", "disputed", "cancelled"].includes(j.status)) {
    const e = data.earning;
    return (
      <Screen title={t("summaryTitle")} back="/jobs/" tabs>
        {j.status === "done" && <Notice kind="warn">{t("waitingConfirm")}. {t("waitingConfirmSub")}</Notice>}
        {j.status === "closed" && <Notice kind="ok">{t("closed")}</Notice>}
        {j.status === "disputed" && <Notice kind="error">{t("disputed")}. {t("disputedSub")}</Notice>}
        {j.status === "cancelled" && <Notice kind="info">{t("cancelled")}</Notice>}
        <Card>
          <h2 className="mb-2 text-[17px] font-bold">{name}, {when(j.scheduled_start, lang)}</h2>
          <Row k={t("started")} v={time(data.report?.started_at || startedEvent?.created_at, lang) || "—"} />
          <Row k={t("finished")} v={time(data.report?.finished_at, lang) || "—"} />
          <Row k={t("photos")} v={String(data.photos.filter((p) => p.kind !== "receipt").length)} />
          <Row k={t("receipts")} v={`${data.receipts.length}, ${money(spent)}`} />
        </Card>
        {e && showMoney && (
          <Card>
            <h2 className="mb-2 text-[17px] font-bold">{t("whatYouGet")}</h2>
            <Row k={t("jobPrice")} v={money(e.agreed_price)} />
            <Row k={t("fee", { p: Number(e.commission_pct) })} v={"− " + money(e.commission_amount)} />
            {Number(e.item_reimbursement) > 0 && <Row k={t("itemsRefund")} v={money(e.item_reimbursement)} />}
            {Number(e.tip) > 0 && <Row k={t("tip")} v={money(e.tip)} />}
            <Row k={t("total")} v={money(e.net_amount)} strong />
            <p className="mt-1.5 text-[13px] text-muted">{t("paidNextPayout")}</p>
          </Card>
        )}
      </Screen>
    );
  }

  const confirmed = j.status === "confirmed";
  const early = startsInMoreThan(j.scheduled_start, 3);
  const onWay = j.status === "on_the_way";
  const working = j.status === "in_progress";

  const footer = confirmed ? (
    withdrawing ? (
      <>
        <p className="font-semibold">{t("cantMakeTitle")}</p>
        <p className="text-[13px] text-muted">{t("cantMakeHelp")}</p>
        <TextArea id="why" label={t("reason")} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="grid grid-cols-2 gap-2.5">
          <Button kind="secondary" onClick={() => setWithdrawing(false)}>{t("cancel")}</Button>
          <Button kind="danger" busy={busy === "withdraw"} disabled={!reason.trim()}
            onClick={() => run("withdraw", async () => supabase.rpc("agent_withdraw_job", { p_booking: id, p_reason: reason.trim() }), () => router.push("/jobs/"))}>
            {t("handBack")}
          </Button>
        </div>
      </>
    ) : (
      <>
        {early && earlyOk && <Notice kind="warn">{t("earlyWarn", { when: when(j.scheduled_start, lang) })}</Notice>}
        <Button busy={busy === "way"} onClick={() => {
          // A visit started well before its booked time is usually a mistake: ask once.
          if (early && !earlyOk) { setEarlyOk(true); return; }
          run("way", async () => { await setStatus("on_the_way"); await logEvent("on_my_way"); });
        }}>{early && earlyOk ? t("onMyWayAnyway") : t("onMyWay")}</Button>
        <button type="button" className="py-1 text-sm font-semibold text-ember" onClick={() => setWithdrawing(true)}>{t("cantMake")}</button>
      </>
    )
  ) : onWay ? (
    <Button busy={busy === "start"} disabled={!hasStartPhoto}
      onClick={() => run("start", async () => {
        await setStatus("in_progress");
        await logEvent("started");
        const { error } = await supabase.from("visit_reports").upsert({ booking_id: id, agent_id: agent.id, started_at: new Date().toISOString() });
        if (error) throw error;
      })}>
      {t("start")}
    </Button>
  ) : working ? (
    <ButtonLink href={`/job/finish/?id=${id}`}>{t("finishJob")}</ButtonLink>
  ) : undefined;

  return (
    <Screen title={confirmed ? t("tabUpcoming") : t("inProgress")} back="/jobs/" footer={footer}>
      {confirmed && <Notice kind="ok">{t("confirmedBanner")}</Notice>}

      {(onWay || working) && (
        <Card className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold">{name}</h2>
            {startedEvent && <span className="rounded-lg bg-mint px-2 py-1 text-xs font-semibold text-forest">{t("startedAt", { t: time(startedEvent.created_at, lang) })}</span>}
          </div>
          <StepLine n={1} state="done" title={t("stepOnWay")} />
          <StepLine n={2} state={hasStartPhoto ? "done" : "now"} title={t("stepStartPhoto")} sub={hasStartPhoto ? "" : t("stepStartPhotoSub")} />
          <StepLine n={3} state={working ? "now" : "next"} title={t("stepDoJob")} sub={t("stepDoJobSub")} />
          <StepLine n={4} state="next" title={t("stepFinish")} />
        </Card>
      )}

      {onWay && !hasStartPhoto && (
        <label className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-pine bg-mint font-semibold text-pine">
          <Icon name="cam" />{busy === "photo" ? t("saving") : t("takeStartPhoto")}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={onStartPhoto} />
        </label>
      )}
      {onWay && <p className="text-[13px] text-muted">{t("locationNote")}</p>}

      {(confirmed || onWay) && details && (
        <>
          <Card className="flex flex-col gap-2.5">
            {confirmed && <h2 className="text-[22px] font-bold">{name}</h2>}
            <div className="flex items-center gap-2 text-sm text-muted"><Icon name="cal" size={18} />{when(j.scheduled_start, lang)}</div>
            <div className="flex items-start gap-2">
              <span className="text-muted"><Icon name="pin" size={18} /></span>
              <span>{details.address_line}{details.landmarks ? <><br /><span className="text-sm text-muted">{details.landmarks}</span></> : null}
                {mapUrl && <><br /><a href={mapUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-pine underline">{t("openMaps")}</a></>}
              </span>
            </div>
          </Card>
          {details.door_code && (
            <Card className="flex flex-col gap-1.5 text-center">
              <div className="font-semibold text-muted">{t("idCode")}</div>
              <div className="text-[40px] font-bold tracking-[12px] text-forest">{details.door_code}</div>
              <div className="text-[13px] text-muted">{t("idCodeSub")}</div>
            </Card>
          )}
          {details.receiving_party_name && (
            <Card className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div><div className="font-semibold">{details.receiving_party_name}</div><div className="text-[13px] text-muted">{t("personVisiting")}</div></div>
                {details.receiving_party_phone && (
                  <a href={`tel:${details.receiving_party_phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-edge bg-white px-3.5 text-sm">
                    <Icon name="phone" size={18} />{t("call")}
                  </a>
                )}
              </div>
              {j.notes && <p className="text-sm text-muted">{t("customerNote")}: {j.notes}</p>}
            </Card>
          )}
        </>
      )}

      {working && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <Link href={`/job/receipt/?id=${id}`} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5">
              <span className="text-pine"><Icon name="receipt" /></span>
              <span className="font-semibold">{t("addReceipt")}</span>
              <span className="text-xs text-muted">{t("itemsBudget", { a: money(data.itemBudget) })}</span>
            </Link>
            <Link href={`/job/budget/?id=${id}`} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5">
              <span className="text-pine"><Icon name="plus" /></span>
              <span className="font-semibold">{t("needMore")}</span>
              <span className="text-xs text-muted">{t("askCustomer")}</span>
            </Link>
          </div>
          {data.receipts.length > 0 && (
            <Card>
              <h2 className="mb-1 text-[15px] font-bold">{t("receipts")}</h2>
              {data.receipts.map((r) => <Row key={r.id} k={r.shop_name || "—"} v={money(r.amount)} />)}
            </Card>
          )}
          {data.requests.length > 0 && (
            <Card>
              <h2 className="mb-1 text-[15px] font-bold">{t("requests")}</h2>
              {data.requests.map((r) => (
                <Row key={r.id} k={`${money(r.amount)} · ${r.note}`} v={t(r.status === "approved" ? "reqApproved" : r.status === "declined" ? "reqDeclined" : "reqWaiting")} />
              ))}
            </Card>
          )}
        </>
      )}

      {(onWay || working) && (
        <>
          {nobodyLeft ? (
            <Notice kind="warn">{t("nobodyHomeOn", { t: nobodyLeft })}</Notice>
          ) : (
            <button type="button" disabled={busy === "nobody"}
              onClick={() => run("nobody", async () => {
                await logEvent("nobody_home");
                await supabase.from("issues").insert({ booking_id: id, raised_by: session.user.id, issue_type: "other", description: "Agent at the door: nobody home" });
              })}
              className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 text-left">
              <span className="text-muted"><Icon name="user" /></span>
              <span className="flex-1"><span className="block font-semibold">{t("nobodyHome")}</span><span className="block text-xs text-muted">{t("nobodyHomeSub", { m: data.waitMinutes })}</span></span>
              <Icon name="chev" size={18} className="text-muted" />
            </button>
          )}
          {sosOpen ? (
            <Card className="flex flex-col gap-2.5 border-[#e2b8af] bg-blush">
              <h2 className="text-[17px] font-bold text-ember">{t("sosTitle")}</h2>
              <p className="text-sm">{msg === t("sosSent") ? t("sosSent") : t("sosHelp")}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <a href="tel:119" className="flex min-h-12 items-center justify-center rounded-2xl bg-ember font-semibold text-white">{t("callPolice")}</a>
                <a href="tel:1990" className="flex min-h-12 items-center justify-center rounded-2xl bg-ember font-semibold text-white">{t("callAmbulance")}</a>
              </div>
              {supportPhone && <a href={`tel:${supportPhone}`} className="flex min-h-12 items-center justify-center rounded-2xl border-[1.5px] border-ember bg-white font-semibold text-ember">{t("callHB")}</a>}
            </Card>
          ) : (
            <Button kind="sos" busy={busy === "sos"} onClick={() => {
              setSosOpen(true);
              run("sos", async () => {
                await logEvent("sos");
                await supabase.from("issues").insert({ booking_id: id, raised_by: session.user.id, issue_type: "safety", description: "SOS pressed by agent" });
              }, () => setMsg(t("sosSent")));
            }}>
              <Icon name="shield" size={20} />{t("sos")}
            </Button>
          )}
        </>
      )}

      {msg && msg !== t("sosSent") && <Notice kind="warn">{msg}</Notice>}
      {(err || loadErr) && <Notice kind="error">{err || loadErr}</Notice>}
    </Screen>
  );
}

function StepLine({ n, state, title, sub }: { n: number; state: "done" | "now" | "next"; title: string; sub?: string }) {
  const circle = state === "done" ? "border-pine bg-pine text-white" : state === "now" ? "border-pine bg-white text-pine" : "border-edge bg-white text-muted";
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${circle}`}>
        {state === "done" ? <Icon name="check" size={16} /> : n}
      </span>
      <div className="flex-1"><div className="font-semibold">{title}</div>{sub && <div className="text-[13px] text-muted">{sub}</div>}</div>
    </div>
  );
}
