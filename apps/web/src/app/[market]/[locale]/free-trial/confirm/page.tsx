import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getApiV1Url } from "@/lib/admin-session";
import TrialShell, { resolveTrialParams } from "../trial-shell";
import p from "../../request-proposal/proposal.module.css";

type Props = { params: Promise<{ market: string; locale: string }>; searchParams: Promise<{ token?: string }> };

export const metadata: Metadata = { title: "NDS Technology", robots: { index: false, follow: false } };

const copy = {
  ar: {
    title: "تأكيد التجربة المجانية",
    summary: "نتأكد من بريدك ثم نجهّز نظامك.",
    okTitle: "تم تأكيد بريدك",
    ok: "نجهّز الآن نظامك التجريبي. ستصلك رسالة بها رابط الدخول وكلمة المرور خلال دقائق.",
    badTitle: "الرابط غير صالح",
    bad: "هذا الرابط غير صالح أو انتهت صلاحيته. يمكنك التسجيل مرة أخرى من صفحة التجربة المجانية.",
    downTitle: "تعذر التأكيد الآن",
    down: "الخدمة غير متاحة مؤقتًا. أعد فتح الرابط بعد قليل."
  },
  en: {
    title: "Confirm your free trial",
    summary: "We confirm your email, then set up your system.",
    okTitle: "Your email is confirmed",
    ok: "We are setting up your trial system now. You will receive an email with the sign-in link and password within minutes.",
    badTitle: "Invalid link",
    bad: "This link is invalid or has expired. You can register again from the free trial page.",
    downTitle: "Could not confirm right now",
    down: "The service is temporarily unavailable. Please open the link again in a moment."
  }
};

async function verify(token: string): Promise<"ok" | "invalid" | "down"> {
  const endpoint = getApiV1Url("public/trials/verify");
  if (!endpoint) return "down";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      cache: "no-store"
    });
    if (response.ok) return "ok";
    return response.status >= 500 ? "down" : "invalid";
  } catch {
    return "down";
  }
}

export default async function ConfirmTrialPage({ params, searchParams }: Props) {
  const resolved = await resolveTrialParams(params);
  if (!resolved) notFound();

  const { market, locale } = resolved;
  const { token } = await searchParams;
  const t = copy[locale];
  const result = token && token.length === 48 ? await verify(token) : "invalid";
  const view = { ok: [t.okTitle, t.ok], invalid: [t.badTitle, t.bad], down: [t.downTitle, t.down] }[result];

  return (
    <TrialShell market={market} locale={locale} title={t.title} summary={t.summary}>
      <div className={p.done2} role="status">
        <svg className={p.check} viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" /><path d={result === "ok" ? "M14 27l8 8 16-17" : "M18 18l16 16M34 18L18 34"} /></svg>
        <h2>{view[0]}</h2>
        <p>{view[1]}</p>
      </div>
    </TrialShell>
  );
}
