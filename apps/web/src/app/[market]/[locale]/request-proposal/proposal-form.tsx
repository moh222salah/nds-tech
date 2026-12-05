"use client";

import { FormEvent, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "../page.module.css";
import p from "./proposal.module.css";
import { offices, salesEmail } from "../home-content";

const solutions = {
  ar: ["أنظمة ERP", "تطبيقات الجوال", "تطوير المواقع", "CRM والأتمتة", "السحابة والبنية التحتية", "التحول الرقمي"],
  en: ["ERP systems", "Mobile applications", "Web development", "CRM & automation", "Cloud & infrastructure", "Digital transformation"]
};

const sectors = {
  ar: ["التصنيع", "المقاولات", "التجزئة والتوزيع", "اللوجستيات", "الرعاية الصحية", "المطاعم والضيافة", "البصريات", "الخدمات القانونية", "قطاع آخر"],
  en: ["Manufacturing", "Construction", "Retail & distribution", "Logistics", "Healthcare", "Restaurants & hospitality", "Optical retail", "Legal services", "Other"]
};

const sizes = ["1–10", "11–50", "51–200", "201+"];

const icons = [
  "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  "M7 3h10v18H7zM11 18h2",
  "M3 5h18v14H3zM3 9h18M9 13l-2 2 2 2M15 13l2 2-2 2",
  "M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM11 8l-5 8M13 8l5 8M8 19h8",
  "M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 18z",
  "M4 17l5-5 4 4 7-8M14 8h6v6"
];

const empty = { service_interest: "", sector: "", size: "", name: "", email: "", phone: "", company: "", message: "", website: "" };

const text = {
  ar: {
    steps: ["الحل", "النشاط", "بياناتك"],
    titles: ["ما الحل الذي تبحث عنه؟", "حدثنا عن نشاطك", "كيف نتواصل معك؟"],
    stepOf: (n: number) => `الخطوة ${n} من 3`,
    sector: "القطاع",
    size: "عدد الموظفين",
    name: "الاسم بالكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    company: "الشركة",
    details: "تفاصيل المشروع",
    consent: "أوافق على استخدام بياناتي للرد على هذا الطلب.",
    next: "التالي",
    back: "السابق",
    sending: "جارٍ الإرسال...",
    send: "إرسال الطلب",
    arrow: "←",
    thanks: "شكرًا لك",
    success: "تم استلام طلبك بنجاح. سيتواصل معك فريقنا.",
    failed: "تعذر إرسال الطلب. حاول مرة أخرى.",
    website: "الموقع",
    pick: "اختر خيارًا واحدًا على الأقل في كل قسم.",
    hint: "يمكنك اختيار أكثر من خيار."
  },
  en: {
    steps: ["Solution", "Business", "Details"],
    titles: ["What are you looking for?", "Tell us about your business", "How can we reach you?"],
    stepOf: (n: number) => `Step ${n} of 3`,
    sector: "Sector",
    size: "Company size",
    name: "Full name",
    email: "Email address",
    phone: "Phone",
    company: "Company",
    details: "Project details",
    consent: "I agree to the use of my details to respond to this request.",
    next: "Next",
    back: "Back",
    sending: "Sending...",
    send: "Send request",
    arrow: "→",
    thanks: "Thank you",
    success: "Your request has been received. Our team will contact you.",
    failed: "Unable to send your request. Please try again.",
    website: "Website",
    pick: "Choose at least one option in each group.",
    hint: "You can choose more than one option."
  }
};

function Choice({ name, value, checked, onPick, tilt = false, className = "", children }: {
  name: string;
  value: string;
  checked: boolean;
  onPick: (value: string) => void;
  tilt?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`${p.choice} ${className}`}>
      <input type="checkbox" name={name} value={value} checked={checked} onChange={() => onPick(value)} />
      <span className={p.body} data-tilt={tilt ? "" : undefined}>{children}</span>
    </label>
  );
}

function tiltMove(event: ReactPointerEvent<HTMLFormElement>) {
  if (event.pointerType !== "mouse") return;
  const element = (event.target as Element).closest<HTMLElement>("[data-tilt]");
  if (!element) return;
  const box = element.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  element.style.setProperty("--tx", String((x - 0.5) * 2));
  element.style.setProperty("--ty", String((y - 0.5) * 2));
  element.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
  element.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
}

function tiltOut(event: ReactPointerEvent<HTMLFormElement>) {
  const element = (event.target as Element).closest<HTMLElement>("[data-tilt]");
  if (!element || element.contains(event.relatedTarget as Node | null)) return;
  element.style.removeProperty("--tx");
  element.style.removeProperty("--ty");
  element.style.removeProperty("--mx");
  element.style.removeProperty("--my");
}

export default function ProposalForm({ market, locale, onSent }: { market: MarketCode; locale: LocaleCode; onSent?: () => void }) {
  const isArabic = locale === "ar";
  const t = text[locale];
  const [step, setStep] = useState(1);
  const [fields, setFields] = useState(empty);
  const [services, setServices] = useState<string[]>([]);
  const [sectorsPicked, setSectorsPicked] = useState<string[]>([]);
  const [sizesPicked, setSizesPicked] = useState<string[]>([]);
  const toggle = (set: (fn: (list: string[]) => string[]) => void, value: string) =>
    set((list) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]));
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [step]);

  function updateField(field: keyof typeof empty, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 3) {
      const missing = step === 1 ? services.length === 0 : sectorsPicked.length === 0 || sizesPicked.length === 0;
      if (missing) { setError(t.pick); return; }
      setError("");
      setStep(step + 1);
      return;
    }

    setBusy(true);
    setError("");
    const unreachable = `${t.failed} ${offices[market].phones[0]} · ${salesEmail}`;
    const { sector: _s, size: _z, message, ...contact } = fields;
    const sep = isArabic ? "، " : ", ";
    const details = [
      `${isArabic ? "الحلول المطلوبة" : "Solutions"}: ${services.join(sep)}`,
      `${isArabic ? "القطاع" : "Sector"}: ${sectorsPicked.join(sep)}`,
      `${isArabic ? "عدد الموظفين" : "Company size"}: ${sizesPicked.join(sep)}`,
      "",
      message
    ].join("\n");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...contact, service_interest: services.join(" · ").slice(0, 120), message: details, market, locale, consent })
      });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status >= 500) { setError(unreachable); return; }
        setError(payload.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload.message);
        return;
      }
      setSent(true);
      onSent?.();
    } catch {
      setError(unreachable);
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
        <i className={p.countdown} aria-hidden="true" />
      </div>
    );
  }

  return (
    <form className={p.form} onSubmit={submit} onPointerMove={tiltMove} onPointerOut={tiltOut}>
      <div className={p.scroll} ref={scroller}>
      <div className={p.head}>
        <p className={p.stepOf}>{t.stepOf(step)}</p>
        <ol className={p.stepper}>
          {t.steps.map((label, index) => (
            <li key={label} className={`${p.stepItem} ${step === index + 1 ? p.current : ""} ${step > index + 1 ? p.done : ""}`} aria-current={step === index + 1 ? "step" : undefined}>
              <button type="button" disabled={step <= index + 1 || busy} onClick={() => { setError(""); setStep(index + 1); }}>
                <span className={p.dot}>{step > index + 1 ? "✓" : index + 1}</span>
                <span className={p.stepLabel}>{label}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className={p.track} aria-hidden="true"><i style={{ width: `${Math.max(4, (step - 1) * 50)}%` }} /></div>
      </div>

      <div className={p.panel} key={step}>
        <h2 className={p.title}>{t.titles[step - 1]}</h2>
        {step < 3 && <p className={p.hint}>{t.hint}</p>}

        {step === 1 && (
          <div className={p.solutionGrid} role="radiogroup" aria-label={t.titles[0]}>
            {solutions[locale].map((item, index) => (
              <Choice key={item} name="service_interest" value={item} checked={services.includes(item)} onPick={(value) => toggle(setServices, value)} tilt className={p.solution}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[index]} /></svg>
                <strong>{item}</strong>
              </Choice>
            ))}
          </div>
        )}

        {step === 2 && (
          <>
            <div className={p.group}>
              <p className={p.groupLabel}>{t.sector}</p>
              <div className={p.chips} role="radiogroup" aria-label={t.sector}>
                {sectors[locale].map((item) => (
                  <Choice key={item} name="sector" value={item} checked={sectorsPicked.includes(item)} onPick={(value) => toggle(setSectorsPicked, value)} className={p.chip}>
                    <span>{item}</span>
                  </Choice>
                ))}
              </div>
            </div>
            <div className={p.group}>
              <p className={p.groupLabel}>{t.size}</p>
              <div className={p.chips} role="radiogroup" aria-label={t.size}>
                {sizes.map((item) => (
                  <Choice key={item} name="size" value={item} checked={sizesPicked.includes(item)} onPick={(value) => toggle(setSizesPicked, value)} className={p.chip}>
                    <span dir="ltr">{item}</span>
                  </Choice>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className={p.recap}>
              {[...services, ...sectorsPicked].map((item) => <span key={item}>{item}</span>)}
              {sizesPicked.map((item) => <span key={item} dir="ltr">{item}</span>)}
            </div>
            <div className={p.fields}>
              <label className={p.field}>{t.name}<input value={fields.name} onChange={(event) => updateField("name", event.target.value)} required maxLength={120} /></label>
              <label className={p.field}>{t.email}<input type="email" value={fields.email} onChange={(event) => updateField("email", event.target.value)} required maxLength={255} /></label>
              <label className={p.field}>{t.phone}<input value={fields.phone} onChange={(event) => updateField("phone", event.target.value)} maxLength={40} placeholder={market === "sa" ? "+966" : "+20"} dir="ltr" /></label>
              <label className={p.field}>{t.company}<input value={fields.company} onChange={(event) => updateField("company", event.target.value)} maxLength={160} /></label>
            </div>
            <label className={p.field}>{t.details}<textarea value={fields.message} onChange={(event) => updateField("message", event.target.value)} required minLength={10} maxLength={4800} rows={5} /></label>
            <label className={styles.honeypot} aria-hidden="true">{t.website}<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(event) => updateField("website", event.target.value)} /></label>
            <label className={p.consent}><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>{t.consent}</span></label>
          </>
        )}
      </div>
      </div>

      <div className={p.foot}>
      {error && <p className={p.error} role="alert">{error}</p>}

      <div className={p.actions}>
        <button type="submit" className={p.primary} disabled={busy}>
          {step < 3 ? t.next : busy ? t.sending : t.send}
          <span aria-hidden="true">{t.arrow}</span>
        </button>
        {step > 1 && <button type="button" className={p.back} onClick={() => setStep(step - 1)} disabled={busy}>{t.back}</button>}
      </div>
      </div>
    </form>
  );
}
