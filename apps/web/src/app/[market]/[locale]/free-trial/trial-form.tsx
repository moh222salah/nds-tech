"use client";

import { FormEvent, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "../page.module.css";
import p from "../request-proposal/proposal.module.css";

const text = {
  ar: {
    title: "ابدأ تجربتك المجانية",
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
      <div className={p.done2} role="status">
        <svg className={p.check} viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" /><path d="M14 27l8 8 16-17" /></svg>
        <h2>{t.thanks}</h2>
        <p>{t.success}</p>
      </div>
    );
  }

  return (
    <form className={p.form} onSubmit={submit}>
      <div className={p.panel}>
        <h2 className={p.title}>{t.title}</h2>
        <div className={p.fields}>
          <label className={p.field}>{t.name}<input value={fields.name} onChange={(e) => update("name", e.target.value)} required maxLength={120} /></label>
          <label className={p.field}>{t.email}<input type="email" value={fields.email} onChange={(e) => update("email", e.target.value)} required maxLength={255} dir="ltr" /></label>
          <label className={p.field}>{t.phone}<input value={fields.phone} onChange={(e) => update("phone", e.target.value)} maxLength={40} placeholder={market === "sa" ? "+966" : "+20"} dir="ltr" /></label>
          <label className={p.field}>{t.company}<input value={fields.company} onChange={(e) => update("company", e.target.value)} required maxLength={160} /></label>
        </div>
        <label className={styles.honeypot} aria-hidden="true">{t.website}<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => update("website", e.target.value)} /></label>
        <label className={p.consent}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>{t.consent}</span></label>
      </div>

      {error && <p className={p.error} role="alert">{error}</p>}

      <div className={p.actions}>
        <button type="submit" className={p.primary} disabled={busy}>{busy ? t.sending : t.send}<span aria-hidden="true">{t.arrow}</span></button>
      </div>
    </form>
  );
}
