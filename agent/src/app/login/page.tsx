"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, loginMethod, errorText, isConfigured } from "@/lib/supabase";
import { useLang } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { Button, Card, Field, Notice, NotConfigured } from "@/components/ui";

/** Turns "077 123 4567" into "+94771234567". */
function toE164(raw: string) {
  const d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return d;
  if (d.startsWith("94")) return "+" + d;
  if (d.startsWith("0")) return "+94" + d.slice(1);
  return "+94" + d;
}

export default function Login() {
  const { t, lang, setLang } = useLang();
  const { session, reload } = useSession();
  const router = useRouter();
  const [who, setWho] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (session) router.replace("/");
  }, [session, router]);

  if (!isConfigured) return <NotConfigured />;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const meta = { data: { role: "agent" }, shouldCreateUser: true };
    const target = loginMethod === "phone" ? toE164(who) : who.trim().toLowerCase();
    const { error } =
      loginMethod === "phone"
        ? await supabase.auth.signInWithOtp({ phone: target, options: meta })
        : await supabase.auth.signInWithOtp({ email: target, options: { ...meta, emailRedirectTo: window.location.origin + "/" } });
    setBusy(false);
    if (error) return setErr(errorText(error));
    setSentTo(target);
  }

  async function saveLanguage() {
    const { data } = await supabase.auth.getUser();
    if (data.user) await supabase.from("profiles").update({ app_language: lang }).eq("id", data.user.id);
  }

  /**
   * Stop-gap login until an email sender is set up: email + the 6-digit code
   * the team gives agents. The code is the account's password, saved on the
   * first login (needs "Confirm email" off in Supabase).
   */
  async function withCode(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const email = who.trim().toLowerCase();
    const password = pass.trim();
    const res = await supabase.auth.signInWithPassword({ email, password });
    let ok = !res.error && Boolean(res.data.session);
    if (res.error && /invalid login/i.test(res.error.message)) {
      const made = await supabase.auth.signUp({ email, password, options: { data: { role: "agent" } } });
      ok = !made.error && Boolean(made.data.session);
    }
    if (!ok) {
      setBusy(false);
      return setErr(t("wrongLogin"));
    }
    await saveLanguage();
    await reload();
    setBusy(false);
    router.replace("/");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!sentTo) return;
    setErr("");
    setBusy(true);
    const { error } =
      loginMethod === "phone"
        ? await supabase.auth.verifyOtp({ phone: sentTo, token: code.trim(), type: "sms" })
        : await supabase.auth.verifyOtp({ email: sentTo, token: code.trim(), type: "email" });
    if (error) {
      setBusy(false);
      return setErr(errorText(error));
    }
    await saveLanguage();
    await reload();
    setBusy(false);
    router.replace("/");
  }

  return (
    <main className="flex flex-1 flex-col gap-4 p-5">
      <div className="flex flex-col gap-1.5 pt-6">
        <div className="text-[15px] font-bold tracking-[3px] text-pine">HANDSBEYOND</div>
        <h1 className="font-serif text-4xl leading-tight text-forest">{t("appName")}</h1>
        <p className="text-[15px] text-muted">{t("tagline")}</p>
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="text-[17px] font-bold">{t("chooseLanguage")}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {(["si", "en"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}
              className={`min-h-13 rounded-full border text-[17px] ${lang === l ? "border-pine bg-mint font-semibold text-forest" : "border-edge bg-white"}`}>
              {l === "si" ? "සිංහල" : "English"}
            </button>
          ))}
        </div>
        <p className="text-[13px] text-muted">{t("changeLater")}</p>
      </Card>

      {loginMethod === "code" ? (
        <form onSubmit={withCode}>
          <Card className="flex flex-col gap-3">
            <Field id="who" label={t("email")} type="email" inputMode="email" autoComplete="email" placeholder="name@example.com"
              required value={who} onChange={(e) => setWho(e.target.value)} />
            <Field id="pass" label={t("loginCode")} type="password" inputMode="numeric" autoComplete="current-password"
              required pattern="[0-9]{6}" maxLength={6} value={pass} onChange={(e) => setPass(e.target.value)} />
            <p className="text-[13px] text-muted">{t("loginCodeHint")}</p>
            {err && <Notice kind="error">{err}</Notice>}
            <Button type="submit" busy={busy}>{t("verify")}</Button>
          </Card>
        </form>
      ) : !sentTo ? (
        <form onSubmit={send}>
          <Card className="flex flex-col gap-3">
            {loginMethod === "phone" ? (
              <Field id="who" label={t("mobile")} type="tel" inputMode="tel" autoComplete="tel" placeholder="07X XXX XXXX"
                required value={who} onChange={(e) => setWho(e.target.value)} />
            ) : (
              <Field id="who" label={t("email")} type="email" inputMode="email" autoComplete="email" placeholder="name@example.com"
                required value={who} onChange={(e) => setWho(e.target.value)} />
            )}
            <p className="text-[13px] text-muted">{t("noPassword")}</p>
            {err && <Notice kind="error">{err}</Notice>}
            <Button type="submit" busy={busy}>{t("sendCode")}</Button>
          </Card>
        </form>
      ) : (
        <form onSubmit={verify}>
          <Card className="flex flex-col gap-3">
            <p className="text-sm">{t(loginMethod === "phone" ? "codeSentPhone" : "codeSentEmail")} <b>{sentTo}</b></p>
            {loginMethod === "email" && <p className="text-[13px] text-muted">{t("codeOrLink")}</p>}
            <Field id="code" label={t("code")} inputMode="numeric" autoComplete="one-time-code" maxLength={8}
              required value={code} onChange={(e) => setCode(e.target.value)} />
            {err && <Notice kind="error">{err}</Notice>}
            <Button type="submit" busy={busy}>{t("verify")}</Button>
            <button type="button" className="text-sm font-semibold text-pine" onClick={() => { setSentTo(null); setCode(""); }}>
              {t(loginMethod === "phone" ? "changeNumber" : "changeEmail")}
            </button>
          </Card>
        </form>
      )}
    </main>
  );
}
