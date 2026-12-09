"use client";

import { FormEvent, InputHTMLAttributes, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "../page.module.css";
import u from "./trial-ui.module.css";

const text = {
  ar: {
    title: "ابدأ تجربتك المجانية",
    badge: "بدون بطاقة ائتمان",
    sub: "أدخل بياناتك وسنجهّز نظامك التجريبي الخاص خلال دقائق.",
    secure: "بياناتك مشفّرة ومحمية",
    name: "الاسم بالكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    company: "اسم الشركة",
    consent: "أوافق على استخدام بياناتي لإنشاء النظام التجريبي والتواصل معي بشأنه.",
    send: "ابدأ التجربة",
    sending: "جارٍ الإرسال...",
    arrow: "←",
    thanks: "تحقق من بريدك",
    success: "أرسلنا لك رسالة تأكيد. اضغط على الرابط فيها وسنجهّز نظامك خلال دقائق.",
    failed: "تعذر إرسال الطلب. حاول مرة أخرى.",
    email_exists: "هذا البريد الإلكتروني مسجّل بالفعل. تحقق من بريدك أو تواصل معنا.",
    company_exists: "اسم الشركة هذا مسجّل بالفعل. استخدم اسمًا آخر أو تواصل معنا.",
    website: "الموقع"
  },
  en: {
    title: "Start your free trial",
    badge: "No credit card required",
    sub: "Enter your details and we set up your private trial system in minutes.",
    secure: "Your data is encrypted and protected",
    name: "Full name",
    email: "Email address",
    phone: "Phone",
    company: "Company name",
    consent: "I agree to the use of my details to create the trial system and contact me about it.",
    send: "Start the trial",
    sending: "Sending...",
    arrow: "→",
    thanks: "Check your email",
    success: "We sent you a confirmation message. Open the link in it and your system is ready within minutes.",
    failed: "Unable to send your request. Please try again.",
    email_exists: "This email is already registered. Check your inbox or contact us.",
    company_exists: "This company name is already registered. Use another name or contact us.",
    website: "Website"
  }
};

const empty = { name: "", email: "", phone: "", company: "", website: "" };

export default function TrialForm({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const t = text[locale];
  const [fields, setFields] = useState(empty);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const update = (field: keyof typeof empty, value: string) => setFields((current) => ({ ...current, [field]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...fields, market, locale, consent })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status >= 500) { setError(t.failed); return; }
        if (payload.message === "email_exists" || payload.message === "company_exists") { setError(t[payload.message as "email_exists" | "company_exists"]); return; }
        setError(payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message ?? t.failed);
        return;
      }
      setSent(true);
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className={u.done} role="status">
        <svg className={u.ring} viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" /><path d="M14 27l8 8 16-17" /></svg>
        <h2>{t.thanks}</h2>
        <p>{t.success}</p>
      </div>
    );
  }

  const icon = {
    name: <path d="M20 21v-1.5a4.5 4.5 0 0 0-4.5-4.5h-7A4.5 4.5 0 0 0 4 19.5V21M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />,
    email: <path d="M3 6h18v12H3zM3 7l9 6.5L21 7" />,
    phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" />,
    company: <path d="M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2M3 21h18" />
  };
  const field = (key: "name" | "email" | "phone" | "company", extra: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={u.field}>
      {t[key]}
      <span className={u.box}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{icon[key]}</svg>
        <input value={fields[key]} onChange={(e) => update(key, e.target.value)} {...extra} />
      </span>
    </label>
  );

  return (
    <form className={u.form} onSubmit={submit}>
      <div className={u.scroll}>
        <div className={u.head}>
          <span className={u.badge}>{t.badge}</span>
          <h2 className={u.title}>{t.title}</h2>
          <p className={u.sub}>{t.sub}</p>
        </div>
        <div className={u.fields}>
          {field("name", { required: true, maxLength: 120, autoComplete: "name" })}
          {field("email", { type: "email", required: true, maxLength: 255, dir: "ltr", autoComplete: "email" })}
          {field("phone", { type: "tel", maxLength: 40, dir: "ltr", autoComplete: "tel", placeholder: market === "sa" ? "+966" : "+20" })}
          {field("company", { required: true, maxLength: 160, autoComplete: "organization" })}
        </div>
        <label className={styles.honeypot} aria-hidden="true">{t.website}<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => update("website", e.target.value)} /></label>
        <label className={u.consent}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>{t.consent}</span></label>
        {error && <p className={u.error} role="alert">{error}</p>}
      </div>
      <div className={u.foot}>
        <span className={u.secure}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2 2 4-4" /></svg>
          {t.secure}
        </span>
        <button type="submit" className={u.cta} disabled={busy} aria-busy={busy}>
          {busy ? <><i className={u.spin} aria-hidden="true" />{t.sending}</> : <>{t.send}<span aria-hidden="true">{t.arrow}</span></>}
        </button>
      </div>
    </form>
  );
}
