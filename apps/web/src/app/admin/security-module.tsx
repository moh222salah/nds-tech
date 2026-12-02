"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { getAdminLocale } from "./admin-tr";
import "./admin-security.css";

type Session = { id: number; label: string | null; browser: string | null; os: string | null; device: string | null; ip: string | null; place: string | null; created_at: string; last_used_at: string | null; current: boolean };
type SecEvent = { id: number; action: string; ip: string | null; browser: string | null; os: string | null; place: string | null; created_at: string };
type Overview = { mfa_enabled: boolean; recovery_remaining: number; sessions: Session[]; events: SecEvent[] };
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
      setData(payload.data as Overview);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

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

  const failed = data ? data.events.filter((event) => event.action === "LOGIN_FAILED").length : 0;
  const checks = data ? [
    { ok: data.mfa_enabled, label: t("التحقق بخطوتين مفعّل", "Two-step verification is on") },
    { ok: data.mfa_enabled && data.recovery_remaining >= 3, label: t("رموز استرداد كافية (3 أو أكثر)", "Enough recovery codes (3+)") },
    { ok: data.sessions.length <= 2, label: t("جلسات نشطة قليلة", "Few active sessions") },
    { ok: failed === 0, label: t("لا محاولات دخول فاشلة حديثة", "No recent failed sign-ins") }
  ] : [];
  const score = checks.length ? Math.round((checks.filter((check) => check.ok).length / checks.length) * 100) : 0;
  const tone = score >= 75 ? "#2bb3a9" : score >= 50 ? "#d4af37" : "#e5646a";
  const others = data ? data.sessions.filter((session) => !session.current).length : 0;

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
        <div><h3>{t("تغيير كلمة المرور", "Change password")}</h3><p className="sec-sub">{t("بعد التغيير تنتهي كل الجلسات الأخرى تلقائيًا.", "Every other session ends automatically after the change.")}</p></div>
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

    <div className="sec-card">
      <div className="sec-head"><h3>{t("الجلسات النشطة", "Active sessions")}</h3>{others > 0 && <button type="button" className="sec-btn danger sm" disabled={busy === "so"} onClick={() => void endOthers()}>{t("إنهاء كل الجلسات الأخرى", "End all other sessions")}</button>}</div>
      <div className="sec-list">{data.sessions.length === 0 ? <p className="sec-empty">—</p> : data.sessions.map((session) => <div key={session.id} className={"sec-item" + (session.current ? " now" : "")}>
        <span className="sec-ic">{session.device === "mobile" ? "📱" : session.device === "tablet" ? "▭" : "🖥"}</span>
        <div><strong>{[session.browser, session.os].filter(Boolean).join(" · ") || session.label || "—"}{session.current ? " — " + t("هذه الجلسة", "this session") : ""}</strong>
          <small dir="ltr">{[session.ip, session.place].filter(Boolean).join(" · ") || "—"} · {t("بدأت", "started")} {fmt(session.created_at)} · {t("آخر نشاط", "last active")} {fmt(session.last_used_at)}</small></div>
        {!session.current && <button type="button" className="sec-btn danger sm" disabled={busy === "s" + session.id} onClick={() => void endSession(session.id)}>{t("إنهاء", "End")}</button>}
      </div>)}</div>
    </div>

    <div className="sec-card">
      <div className="sec-head"><h3>{t("آخر أحداث الحساب", "Recent account activity")}</h3></div>
      <div className="sec-list">{data.events.length === 0 ? <p className="sec-empty">{t("لا أحداث مسجلة بعد.", "No events yet.")}</p> : data.events.map((event) => <div key={event.id} className={"sec-item" + (event.action === "LOGIN_FAILED" ? " sec-bad" : "")}>
        <span className="sec-ic">{event.action === "LOGIN_FAILED" ? "!" : event.action === "LOGIN" ? "↪" : "◈"}</span>
        <div><strong>{EVENT_TEXT[event.action] ? EVENT_TEXT[event.action][en ? 1 : 0] : event.action}</strong>
          <small dir="ltr">{[[event.browser, event.os].filter(Boolean).join(" · "), event.ip, event.place].filter(Boolean).join(" · ") || "—"}</small></div>
        <small>{fmt(event.created_at)}</small>
      </div>)}</div>
    </div>
  </section>;
}
