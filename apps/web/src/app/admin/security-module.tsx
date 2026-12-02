"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { getAdminLocale } from "./admin-tr";
import "./admin-security.css";

type Session = { id: number; label: string | null; browser: string | null; os: string | null; device: string | null; ip: string | null; city: string | null; country: string | null; created_at: string; last_used_at: string | null; expires_at: string | null; current: boolean };
type SecEvent = { id: number; action: string; ip: string | null; browser: string | null; os: string | null; device: string | null; city: string | null; country: string | null; created_at: string };
type Stats = { logins_30d: number; failed_30d: number; failed_7d: number; ips_30d: number; last_failed_at: string | null; password_changed_at: string | null };
type Overview = { mfa_enabled: boolean; recovery_remaining: number; sessions: Session[]; events: SecEvent[]; stats: Stats };
type Notice = { kind: "ok" | "bad"; text: string };

const EVENT_TEXT: Record<string, [string, string]> = {
  LOGIN: ["تسجيل دخول", "Signed in"],
  LOGIN_FAILED: ["محاولة دخول فاشلة", "Failed sign-in"],
  MFA_ENABLED: ["تفعيل التحقق بخطوتين", "Two-step verification on"],
  MFA_DISABLED: ["إيقاف التحقق بخطوتين", "Two-step verification off"],
  PASSWORD_CHANGED: ["تغيير كلمة المرور", "Password changed"],
  SESSIONS_REVOKED: ["إنهاء جلسات", "Sessions ended"],
  RECOVERY_CODES_RENEWED: ["تجديد رموز الاسترداد", "Recovery codes renewed"]
};

const ZERO_STATS: Stats = { logins_30d: 0, failed_30d: 0, failed_7d: 0, ips_30d: 0, last_failed_at: null, password_changed_at: null };
const PRIVATE_IP = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fe80:|fc|fd)/i;
const DEVICES: Record<string, [string, string]> = { desktop: ["حاسوب", "Desktop"], mobile: ["هاتف", "Phone"], tablet: ["جهاز لوحي", "Tablet"], bot: ["آلي", "Automated"] };
const DEVICE_PATH: Record<string, string> = {
  desktop: "M3 6a2 2 0 012-2h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM8 21h8M12 17v4",
  mobile: "M8 2h8a1 1 0 011 1v18a1 1 0 01-1 1H8a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
  tablet: "M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM11 17h2",
  bot: "M7 8h10a2 2 0 012 2v7a2 2 0 01-2 2H7a2 2 0 01-2-2v-7a2 2 0 012-2zM12 4v4M9 13h.01M15 13h.01"
};
const EVENT_STYLE: Record<string, { tone: string; path: string }> = {
  LOGIN: { tone: "ok", path: "M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" },
  LOGIN_FAILED: { tone: "bad", path: "M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" },
  MFA_ENABLED: { tone: "gold", path: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" },
  MFA_DISABLED: { tone: "bad", path: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" },
  PASSWORD_CHANGED: { tone: "blue", path: "M21 2l-2 2m-7.6 7.6a5.5 5.5 0 11-7.8 7.8 5.5 5.5 0 017.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" },
  SESSIONS_REVOKED: { tone: "gray", path: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" },
  RECOVERY_CODES_RENEWED: { tone: "gold", path: "M20 12a8 8 0 11-2.3-5.6M20 4v5h-5" }
};
const OTHER_EVENT = { tone: "gray", path: "M12 8v4l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" };

function Glyph({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}

function relTime(value: string | null, lang: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const units: Array<["day" | "hour" | "minute", number]> = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return rtf.format(0, "second");
}

function dayKey(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.getFullYear() + "-" + date.getMonth() + "-" + date.getDate();
}

function placeOf(city: string | null, country: string | null, ip: string | null, en: boolean): { code: string; text: string } | null {
  const code = (country ?? "").toUpperCase();
  if (code) {
    let name = code;
    try { name = new Intl.DisplayNames([en ? "en" : "ar"], { type: "region" }).of(code) ?? code; } catch { /* keep the code */ }
    return { code, text: [city, name].filter(Boolean).join(en ? ", " : "، ") };
  }
  if (ip && PRIVATE_IP.test(ip)) return { code: "", text: en ? "Local network" : "شبكة محلية" };
  return null;
}

export default function SecurityModule() {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const lang = en ? "en-GB" : "ar-EG";

  const [data, setData] = useState<Overview | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState("");
  const [mfaPw, setMfaPw] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState("");
  const [qr, setQr] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [rcPw, setRcPw] = useState("");
  const [rcCode, setRcCode] = useState("");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwCode, setPwCode] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/security", { cache: "no-store" });
      if (!response.ok) throw new Error("load");
      const payload = await response.json();
      setData({ ...(payload.data as Overview), stats: (payload.data as Overview).stats ?? ZERO_STATS });
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  async function call(url: string, method: string, body: unknown, key: string) {
    setBusy(key);
    setNotice(null);
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const details = payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message;
        setNotice({ kind: "bad", text: details ?? t("تعذر تنفيذ الطلب.", "The request could not be completed.") });
        return null;
      }
      return payload;
    } catch {
      setNotice({ kind: "bad", text: t("تعذر الاتصال بالخدمة.", "Could not reach the service.") });
      return null;
    } finally {
      setBusy("");
    }
  }

  const ok = (text: string) => setNotice({ kind: "ok", text });
  const enabled = Boolean(data?.mfa_enabled);

  async function submitMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enabled) {
      if (!(await call("/api/auth/mfa/disable", "POST", { password: mfaPw, code }, "mfa"))) return;
      setCodes([]);
      ok(t("تم إيقاف التحقق بخطوتين.", "Two-step verification is off."));
    } else if (!secret) {
      const payload = await call("/api/auth/mfa/setup", "POST", { password: mfaPw }, "mfa");
      if (!payload) return;
      setSecret(payload.data.secret);
      setQr(await QRCode.toDataURL(payload.data.otpauth_url, { margin: 1, width: 176 }));
    } else {
      const payload = await call("/api/auth/mfa/confirm", "POST", { code }, "mfa");
      if (!payload) return;
      setCodes(payload.data.recovery_codes);
      setSecret("");
      setQr("");
      ok(t("تم تفعيل التحقق بخطوتين. احفظ رموز الاسترداد الآن.", "Two-step verification is on. Save your recovery codes now."));
    }
    setMfaPw("");
    setCode("");
    await load();
  }

  async function renewCodes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = await call("/api/auth/mfa/recovery", "POST", { password: rcPw, code: rcCode }, "rc");
    if (!payload) return;
    setCodes(payload.data.recovery_codes);
    setRcPw("");
    setRcCode("");
    ok(t("تم إصدار رموز استرداد جديدة وإلغاء القديمة.", "New recovery codes issued; the old ones no longer work."));
    await load();
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPw !== confirmPw) {
      setNotice({ kind: "bad", text: t("تأكيد كلمة المرور غير مطابق.", "The confirmation does not match.") });
      return;
    }
    const body = { current_password: curPw, password: newPw, password_confirmation: confirmPw, ...(enabled ? { code: pwCode } : {}) };
    if (!(await call("/api/auth/password", "POST", body, "pw"))) return;
    setCurPw(""); setNewPw(""); setConfirmPw(""); setPwCode("");
    ok(t("تم تغيير كلمة المرور وإنهاء باقي الجلسات.", "Password changed and other sessions ended."));
    await load();
  }

  async function endSession(id: number) {
    if (!(await call(`/api/auth/sessions/${id}`, "DELETE", undefined, "s" + id))) return;
    ok(t("تم إنهاء الجلسة.", "Session ended."));
    await load();
  }

  async function endOthers() {
    if (!window.confirm(t("إنهاء كل الجلسات الأخرى؟", "End all other sessions?"))) return;
    if (!(await call("/api/auth/sessions/others", "DELETE", undefined, "so"))) return;
    ok(t("تم إنهاء باقي الجلسات.", "Other sessions ended."));
    await load();
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); ok(t("تم النسخ.", "Copied.")); }
    catch { setNotice({ kind: "bad", text: t("تعذر النسخ.", "Could not copy.") }); }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([codes.join("\n") + "\n"], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "nds-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  function fmt(value: string | null): string {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
  }

  const rules = useMemo<Array<[boolean, string]>>(() => [
    [newPw.length >= 12, t("12 حرفًا على الأقل", "12+ characters")],
    [/[a-z]/.test(newPw) && /[A-Z]/.test(newPw), t("حروف كبيرة وصغيرة", "Upper and lower case")],
    [/\d/.test(newPw), t("رقم", "A number")],
    [/[^A-Za-z0-9]/.test(newPw), t("رمز خاص", "A symbol")]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [newPw, en]);
  const strength = rules.filter((rule) => rule[0]).length;

  const failed = data ? data.stats.failed_7d : 0;
  const checks = data ? [
    { ok: data.mfa_enabled, label: t("التحقق بخطوتين مفعّل", "Two-step verification is on") },
    { ok: data.mfa_enabled && data.recovery_remaining >= 3, label: t("رموز استرداد كافية (3 أو أكثر)", "Enough recovery codes (3+)") },
    { ok: data.sessions.length <= 2, label: t("جلسات نشطة قليلة", "Few active sessions") },
    { ok: failed === 0, label: t("لا محاولات دخول فاشلة خلال 7 أيام", "No failed sign-ins in 7 days") }
  ] : [];
  const score = checks.length ? Math.round((checks.filter((check) => check.ok).length / checks.length) * 100) : 0;
  const tone = score >= 75 ? "#2bb3a9" : score >= 50 ? "#d4af37" : "#e5646a";
  const others = data ? data.sessions.filter((session) => !session.current).length : 0;
  const lastLogin = data ? data.events.find((event) => event.action === "LOGIN") : undefined;
  const nextExpiry = data ? data.sessions.map((item) => (item.expires_at ? new Date(item.expires_at).getTime() : 0)).filter((n) => n > 0).sort((a, b) => a - b)[0] : undefined;
  const dayText = (value: string): string => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    const key = dayKey(value);
    if (key === dayKey(new Date().toISOString())) return t("اليوم", "Today");
    if (key === dayKey(new Date(Date.now() - 86400000).toISOString())) return t("أمس", "Yesterday");
    return new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(date);
  };

  if (loadError && !data) return <section className="sec"><div className="sec-card sec-empty">{t("تعذر تحميل بيانات الأمان.", "Could not load security data.")} <button type="button" className="sec-btn ghost sm" onClick={() => void load()}>{t("إعادة المحاولة", "Retry")}</button></div></section>;
  if (!data) return <section className="sec"><div className="sec-card sec-empty">{t("جارٍ التحميل...", "Loading...")}</div></section>;

  return <section className="sec">
    {notice && <div className={"sec-notice " + notice.kind} role="status">{notice.text}</div>}

    {codes.length > 0 && <div className="sec-card">
      <div className="sec-head"><h3>{t("رموز الاسترداد", "Recovery codes")}</h3><span className="sec-chip on">{t("تظهر مرة واحدة", "Shown once")}</span></div>
      <p className="sec-sub">{t("احفظها في مكان آمن. كل رمز يعمل مرة واحدة ولن تظهر مرة أخرى.", "Keep them somewhere safe. Each code works once and will not be shown again.")}</p>
      <div className="sec-codes" dir="ltr">{codes.map((item) => <code key={item}>{item}</code>)}</div>
      <div className="sec-actions">
        <button type="button" className="sec-btn sm" onClick={() => void copy(codes.join("\n"))}>{t("نسخ الكل", "Copy all")}</button>
        <button type="button" className="sec-btn ghost sm" onClick={download}>{t("تنزيل ملف", "Download file")}</button>
        <button type="button" className="sec-btn ghost sm" onClick={() => setCodes([])}>{t("تم الحفظ، إخفاء", "Saved, hide")}</button>
      </div>
    </div>}

    <div className="sec-main">
    <div className="sec-row">
      <div className="sec-card sec-score">
        <h3>{t("مؤشر أمان الحساب", "Account security level")}</h3>
        <div className="sec-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="bg" cx="50" cy="50" r="44" /><circle className="fg" cx="50" cy="50" r="44" stroke={tone} strokeDasharray={`${score * 2.7646} 276.46`} /></svg>
          <b>{score}%</b>
        </div>
        <ul className="sec-checks">{checks.map((check) => <li key={check.label} className={check.ok ? "ok" : ""}><i>{check.ok ? "✓" : "!"}</i>{check.label}</li>)}</ul>
      </div>

      <form className="sec-card sec-form" onSubmit={submitMfa}>
        <div className="sec-head"><h3>{t("التحقق بخطوتين (TOTP)", "Two-step verification (TOTP)")}</h3><span className={"sec-chip " + (enabled ? "on" : "off")}>{enabled ? t("مفعّل", "On") : t("متوقف", "Off")}</span></div>
        {qr ? <div className="sec-mfa-body">
          <div className="sec-qr"><img src={qr} width={152} height={152} alt={t("رمز QR لإعداد تطبيق المصادقة", "QR code for your authenticator app")} /></div>
          <div className="sec-key">
            <p>{t("امسح الرمز بتطبيق المصادقة، أو أدخل المفتاح يدويًا، ثم اكتب الرمز الظاهر.", "Scan the code with your authenticator app, or enter the key manually, then type the code it shows.")}</p>
            <code className="sec-code" dir="ltr">{secret}</code>
            <div className="sec-actions" style={{ marginTop: 8 }}><button type="button" className="sec-btn ghost sm" onClick={() => void copy(secret)}>{t("نسخ المفتاح", "Copy key")}</button></div>
          </div>
        </div> : <p className="sec-sub">{enabled ? t("حسابك محمي بخطوة ثانية عند الدخول. لإيقافها أدخل كلمة المرور والرمز.", "Your account asks for a second step at sign-in. To turn it off, enter your password and a code.") : t("أضف طبقة حماية ثانية عبر Google Authenticator أو Microsoft Authenticator.", "Add a second layer with Google Authenticator or Microsoft Authenticator.")}</p>}
        <div className="sec-fields">
          {(enabled || !secret) && <label className="sec-field">{t("كلمة المرور الحالية", "Current password")}<input type="password" dir="ltr" autoComplete="current-password" value={mfaPw} onChange={(e) => setMfaPw(e.target.value)} required maxLength={255} /></label>}
          {(enabled || secret) && <label className="sec-field">{enabled ? t("رمز التحقق أو الاسترداد", "Verification or recovery code") : t("رمز التحقق", "Verification code")}<input dir="ltr" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.trim())} required maxLength={enabled ? 32 : 6} /></label>}
        </div>
        <div className="sec-actions"><button className={"sec-btn" + (enabled ? " danger" : "")} disabled={busy === "mfa"}>{busy === "mfa" ? t("جارٍ التنفيذ...", "Working...") : enabled ? t("إيقاف التحقق", "Turn off") : secret ? t("تأكيد التفعيل", "Confirm") : t("بدء الإعداد", "Start setup")}</button></div>
      </form>
    </div>

    <div className="sec-row even">
      <form className="sec-card sec-form" onSubmit={changePassword}>
        <div><h3>{t("تغيير كلمة المرور", "Change password")}</h3><p className="sec-sub">{t("بعد التغيير تنتهي كل الجلسات الأخرى تلقائيًا.", "Every other session ends automatically after the change.")}{data.stats.password_changed_at ? " " + t("آخر تغيير: ", "Last changed: ") + relTime(data.stats.password_changed_at, lang) : ""}</p></div>
        <label className="sec-field">{t("كلمة المرور الحالية", "Current password")}<input type="password" dir="ltr" autoComplete="current-password" value={curPw} onChange={(e) => setCurPw(e.target.value)} required maxLength={255} /></label>
        <div className="sec-fields">
          <label className="sec-field">{t("كلمة المرور الجديدة", "New password")}<input type="password" dir="ltr" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required maxLength={255} /></label>
          <label className="sec-field">{t("تأكيد كلمة المرور", "Confirm password")}<input type="password" dir="ltr" autoComplete="new-password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required maxLength={255} /></label>
        </div>
        <div className={"sec-meter " + (strength <= 1 ? "weak" : strength <= 3 ? "mid" : "")}>{[1, 2, 3, 4].map((n) => <i key={n} className={strength >= n ? "on" : ""} />)}</div>
        <ul className="sec-rules">{rules.map((rule) => <li key={rule[1]} className={rule[0] ? "ok" : ""}>{rule[0] ? "✓ " : "• "}{rule[1]}</li>)}</ul>
        {enabled && <label className="sec-field">{t("رمز التحقق", "Verification code")}<input dir="ltr" inputMode="numeric" autoComplete="one-time-code" value={pwCode} onChange={(e) => setPwCode(e.target.value.trim())} required maxLength={32} /></label>}
        <div className="sec-actions"><button className="sec-btn" disabled={busy === "pw" || strength < 4}>{busy === "pw" ? t("جارٍ التنفيذ...", "Working...") : t("تغيير كلمة المرور", "Change password")}</button></div>
      </form>

      {enabled && <form className="sec-card sec-form" onSubmit={renewCodes}>
        <div><h3>{t("رموز الاسترداد", "Recovery codes")}</h3><p className="sec-sub">{enabled ? t(`المتبقي: ${data.recovery_remaining} رمز. تجديدها يلغي القديمة.`, `${data.recovery_remaining} left. Renewing cancels the old ones.`) : t("تتوفر بعد تفعيل التحقق بخطوتين.", "Available once two-step verification is on.")}</p></div>
        {enabled && <>
          <div className="sec-fields">
            <label className="sec-field">{t("كلمة المرور", "Password")}<input type="password" dir="ltr" autoComplete="current-password" value={rcPw} onChange={(e) => setRcPw(e.target.value)} required maxLength={255} /></label>
            <label className="sec-field">{t("رمز التحقق", "Verification code")}<input dir="ltr" inputMode="numeric" autoComplete="one-time-code" value={rcCode} onChange={(e) => setRcCode(e.target.value.trim())} required maxLength={32} /></label>
          </div>
          <div className="sec-actions"><button className="sec-btn" disabled={busy === "rc"}>{busy === "rc" ? t("جارٍ التنفيذ...", "Working...") : t("إصدار رموز جديدة", "Issue new codes")}</button></div>
        </>}
      </form>}
    </div>
    </div>

    <div className="sec-kpis">
      <div className="sec-kpi"><span>{t("جلسات نشطة", "Active sessions")}</span><strong>{data.sessions.length}</strong><small>{nextExpiry ? t("أقرب انتهاء ", "Next expiry ") + relTime(new Date(nextExpiry).toISOString(), lang) : "—"}</small></div>
      <div className="sec-kpi gold"><span>{t("تسجيلات الدخول (30 يومًا)", "Sign-ins (30 days)")}</span><strong>{data.stats.logins_30d}</strong><small>{lastLogin ? t("آخر دخول ", "Last ") + relTime(lastLogin.created_at, lang) : "—"}</small></div>
      <div className={"sec-kpi" + (data.stats.failed_7d > 0 ? " bad" : "")}><span>{t("محاولات فاشلة (7 أيام)", "Failed attempts (7 days)")}</span><strong>{data.stats.failed_7d}</strong><small>{data.stats.last_failed_at ? t("آخرها ", "Last ") + relTime(data.stats.last_failed_at, lang) : t("لا شيء مسجل", "None recorded")}</small></div>
      <div className="sec-kpi"><span>{t("عناوين IP مختلفة (30 يومًا)", "Distinct IPs (30 days)")}</span><strong>{data.stats.ips_30d}</strong><small>{t("من محاولات الدخول", "from sign-in attempts")}</small></div>
    </div>

    <div className="sec-duo">
      <div className="sec-card sec-panel">
        <div className="sec-head"><h3>{t("الجلسات النشطة", "Active sessions")}<em className="sec-count">{data.sessions.length}</em></h3>{others > 0 && <button type="button" className="sec-btn danger sm" disabled={busy === "so"} onClick={() => void endOthers()}>{t("إنهاء كل الجلسات الأخرى", "End all other sessions")}</button>}</div>
        <div className="sec-scroll">{data.sessions.length === 0 ? <p className="sec-empty">—</p> : data.sessions.map((session) => {
          const where = placeOf(session.city, session.country, session.ip, en);
          const fresh = session.last_used_at ? Date.now() - new Date(session.last_used_at).getTime() < 300000 : false;
          const started = new Date(session.created_at).getTime();
          const ends = session.expires_at ? new Date(session.expires_at).getTime() : 0;
          const pct = ends > started ? Math.max(0, Math.min(100, Math.round(((ends - Date.now()) / (ends - started)) * 100))) : 0;
          const title = [session.browser, session.os].filter(Boolean).join(" · ");
          const kind = session.device ?? "";
          return <article key={session.id} className={"sec-ses" + (session.current ? " now" : "")}>
            <div className="sec-ses-top">
              <span className="sec-dev"><Glyph d={DEVICE_PATH[kind] ?? DEVICE_PATH.desktop} /></span>
              <div className="sec-ses-main">
                <strong>{title || t("جلسة بدون تفاصيل الجهاز", "Session without device details")}</strong>
                <div className="sec-badges">
                  {session.current && <span className="sec-badge ok">{t("هذه الجلسة", "This session")}</span>}
                  {fresh && <span className="sec-badge live"><i />{t("نشطة الآن", "Active now")}</span>}
                  {DEVICES[kind] && <span className="sec-badge">{DEVICES[kind][en ? 1 : 0]}</span>}
                </div>
              </div>
              {!session.current && <button type="button" className="sec-btn danger sm" disabled={busy === "s" + session.id} onClick={() => void endSession(session.id)}>{t("إنهاء", "End")}</button>}
            </div>
            <div className="sec-meta">
              <div><span>{t("عنوان IP", "IP address")}</span><b>{session.ip ? <span className="sec-ip" dir="ltr">{session.ip}</span> : "—"}</b></div>
              <div><span>{t("الموقع", "Location")}</span><b>{where ? <>{where.code ? <span className="sec-cc">{where.code}</span> : null}{where.text}</> : "—"}</b></div>
              <div><span>{t("بدأت", "Started")}</span><b>{relTime(session.created_at, lang)}</b><small>{fmt(session.created_at)}</small></div>
              <div><span>{t("آخر نشاط", "Last active")}</span><b>{relTime(session.last_used_at, lang)}</b><small>{fmt(session.last_used_at)}</small></div>
            </div>
            {session.expires_at && <div className="sec-life"><div><span>{t("تنتهي الجلسة ", "Expires ") + relTime(session.expires_at, lang)}</span><em>{pct}%</em></div><i><b style={{ width: pct + "%" }} /></i></div>}
            {!session.browser && !session.os && <p className="sec-note">{t("جلسة سُجّلت قبل تتبع تفاصيل الجهاز، فلا تتوفر بياناتها.", "Created before device details were tracked, so none are available.")}</p>}
          </article>;
        })}</div>
      </div>

      <div className="sec-card sec-panel">
        <div className="sec-head"><h3>{t("آخر أحداث الحساب", "Recent account activity")}<em className="sec-count">{data.events.length}</em></h3><span className="sec-chip on">{t("مباشر", "Live")}</span></div>
        <div className="sec-scroll">{data.events.length === 0 ? <p className="sec-empty">{t("لا أحداث مسجلة بعد.", "No events yet.")}</p> : <ol className="sec-tl">{data.events.map((event, index) => {
          const style = EVENT_STYLE[event.action] ?? OTHER_EVENT;
          const bad = event.action === "LOGIN_FAILED";
          const where = placeOf(event.city, event.country, event.ip, en);
          const device = [event.browser, event.os].filter(Boolean).join(" · ");
          const showDay = index === 0 || dayKey(event.created_at) !== dayKey(data.events[index - 1].created_at);
          return <li key={event.id}>
            {showDay && <div className="sec-day">{dayText(event.created_at)}</div>}
            <div className="sec-ev">
              <span className={"sec-node n-" + style.tone}><Glyph d={style.path} /></span>
              <div className={"sec-ev-card" + (bad ? " bad" : "")}>
                <div className="sec-ev-head"><strong>{EVENT_TEXT[event.action] ? EVENT_TEXT[event.action][en ? 1 : 0] : event.action}</strong><span className={"sec-res " + (bad ? "bad" : "ok")}>{bad ? t("فشل", "Failed") : t("نجاح", "Success")}</span></div>
                <div className="sec-ev-meta">
                  {device && <span className="sec-ev-dev"><Glyph d={DEVICE_PATH[event.device ?? ""] ?? DEVICE_PATH.desktop} />{device}</span>}
                  {event.ip && <span className="sec-ip" dir="ltr">{event.ip}</span>}
                  {where && <span className="sec-where">{where.code ? <span className="sec-cc">{where.code}</span> : null}{where.text}</span>}
                  {!device && !event.ip && !where && <span className="sec-muted">{t("لا تتوفر تفاصيل (حدث قديم)", "No details (older event)")}</span>}
                </div>
                <div className="sec-ev-time"><b>{relTime(event.created_at, lang)}</b> · {fmt(event.created_at)}</div>
              </div>
            </div>
          </li>;
        })}</ol>}</div>
      </div>
    </div>
  </section>;
}
