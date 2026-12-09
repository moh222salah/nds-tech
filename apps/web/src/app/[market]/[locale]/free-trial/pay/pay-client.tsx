"use client";

import { useEffect, useState } from "react";
import type { LocaleCode } from "@/lib/content-api";
import p from "../../request-proposal/proposal.module.css";

const text = {
  ar: {
    going: "جارٍ تحويلك إلى صفحة الدفع...",
    paid: "هذا الاشتراك مدفوع بالفعل ونظامك يعمل.",
    invalid: "رابط الدفع غير صالح.",
    unavailable: "الدفع الإلكتروني غير متاح حاليًا. يرجى التواصل معنا.",
    failed: "تعذر فتح صفحة الدفع. حاول مرة أخرى.",
    retry: "إعادة المحاولة"
  },
  en: {
    going: "Redirecting you to the payment page...",
    paid: "This subscription is already paid and your system is running.",
    invalid: "This payment link is not valid.",
    unavailable: "Online payment is not available yet. Please contact us.",
    failed: "Could not open the payment page. Please try again.",
    retry: "Try again"
  }
};

export default function PayClient({ locale, token }: { locale: LocaleCode; token: string }) {
  const t = text[locale];
  const [message, setMessage] = useState(t.going);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    setMessage(t.going);

    async function start() {
      if (token.length !== 48) { setMessage(t.invalid); setFailed(true); return; }
      try {
        const response = await fetch("/api/trial/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ token })
        });
        const payload = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (response.ok && typeof payload.url === "string" && payload.url.startsWith("https://")) {
          window.location.assign(payload.url);
          return;
        }
        setFailed(true);
        setMessage(response.status === 409 ? t.paid : response.status === 404 ? t.invalid : response.status === 503 ? t.unavailable : t.failed);
      } catch {
        if (!cancelled) { setFailed(true); setMessage(t.failed); }
      }
    }

    void start();
    return () => { cancelled = true; };
  }, [token, attempt, t]);

  return (
    <div className={p.done2} role="status">
      <h2>{message}</h2>
      {failed && <button type="button" className={p.primary} onClick={() => setAttempt((n) => n + 1)}>{t.retry}</button>}
    </div>
  );
}
