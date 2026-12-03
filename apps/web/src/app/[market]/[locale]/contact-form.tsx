"use client";

import { FormEvent, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "./page.module.css";
import type { Stored } from "@/lib/site-sections";
import { offices, salesEmail } from "./home-content";

export default function ContactForm({ market, locale, content }: { market: MarketCode; locale: LocaleCode; content?: Stored }) {
  const isArabic = locale === "ar";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [offline, setOffline] = useState(false);
  const [consent, setConsent] = useState(false);
  const [fields, setFields] = useState({ name: "", email: "", phone: "", company: "", service_interest: "", message: "", website: "" });

  function updateField(field: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setSuccess(false);
    setOffline(false);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...fields, market, locale, consent })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status >= 500) { setOffline(true); return; }
        setMessage(payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message);
        return;
      }
      setSuccess(true);
      setMessage(isArabic ? "تم استلام رسالتك بنجاح. سيتواصل معك فريقنا." : "Your inquiry has been received. Our team will contact you.");
      setFields({ name: "", email: "", phone: "", company: "", service_interest: "", message: "", website: "" });
      setConsent(false);
    } catch {
      setOffline(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="contact" className={styles.contact} lang={locale} dir={isArabic ? "rtl" : "ltr"}>
      <div className={styles.contactIntro}>
        <span className={styles.eyebrow}>{content?.eyebrow || (isArabic ? "تواصل معنا" : "GET IN TOUCH")}</span>
        <h2>{content?.title || (isArabic ? "لنبدأ في تطوير فكرتك." : "Let's move your idea forward.")}</h2>
        <p>{content?.body || (isArabic ? "أخبرنا عن احتياجك، وسيتواصل معك الفريق المختص." : "Tell us what you are looking to achieve and the right team will get back to you.")}</p>
      </div>
      <form className={styles.contactForm} onSubmit={submit}>
        <div className={styles.contactGrid}>
          <label>{isArabic ? "الاسم بالكامل" : "Full name"}<input value={fields.name} onChange={(event) => updateField("name", event.target.value)} required maxLength={120} /></label>
          <label>{isArabic ? "البريد الإلكتروني" : "Email address"}<input type="email" value={fields.email} onChange={(event) => updateField("email", event.target.value)} required maxLength={255} /></label>
          <label>{isArabic ? "رقم الهاتف" : "Phone"}<input value={fields.phone} onChange={(event) => updateField("phone", event.target.value)} maxLength={40} /></label>
          <label>{isArabic ? "الشركة" : "Company"}<input value={fields.company} onChange={(event) => updateField("company", event.target.value)} maxLength={160} /></label>
        </div>
        <label>{isArabic ? "الخدمة المطلوبة" : "Service of interest"}<input value={fields.service_interest} onChange={(event) => updateField("service_interest", event.target.value)} maxLength={120} placeholder={isArabic ? "مثال: تطوير البرمجيات" : "e.g. Software development"} /></label>
        <label>{isArabic ? "تفاصيل المشروع" : "How can we help?"}<textarea value={fields.message} onChange={(event) => updateField("message", event.target.value)} required minLength={10} maxLength={5000} rows={5} /></label>
        <label className={styles.honeypot} aria-hidden="true">{isArabic ? "الموقع" : "Website"}<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(event) => updateField("website", event.target.value)} /></label>
        <label className={styles.consent}><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>{isArabic ? "أوافق على استخدام بياناتي للرد على هذا الطلب." : "I agree to the use of my details to respond to this inquiry."}</span></label>
        {message && <p className={success ? styles.success : styles.error} role="status">{message}</p>}
        {offline && (
          <p className={styles.error} role="alert">
            {isArabic ? "تعذر إرسال الرسالة الآن. تواصل معنا مباشرة: " : "We could not send your message right now. Reach us directly: "}
            <a href={`https://wa.me/${offices[market].phones[0].replace(/\D/g, "")}`} target="_blank" rel="noreferrer">{isArabic ? "واتساب" : "WhatsApp"}</a>
            {" · "}
            <a href={`mailto:${salesEmail}`}>{salesEmail}</a>
          </p>
        )}
        <button type="submit" disabled={busy}>{busy ? (isArabic ? "جارٍ الإرسال..." : "Sending...") : (isArabic ? "إرسال الطلب" : "Send inquiry")} <span>→</span></button>
      </form>
    </section>
  );
}
