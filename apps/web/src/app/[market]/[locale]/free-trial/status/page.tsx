import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrialShell, { resolveTrialParams } from "../trial-shell";
import p from "../../request-proposal/proposal.module.css";

type Props = { params: Promise<{ market: string; locale: string }>; searchParams: Promise<{ state?: string }> };

export const metadata: Metadata = { title: "NDS Technology", robots: { index: false, follow: false } };

const copy = {
  ar: {
    title: "الاشتراك",
    summary: "حالة عملية الدفع.",
    paidTitle: "تم الدفع بنجاح",
    paid: "شكرًا لك. سيستمر نظامك في العمل، وإن كان متوقفًا فسيُعاد تشغيله خلال لحظات. سترسل لك رسالة تأكيد.",
    cancelledTitle: "لم تكتمل عملية الدفع",
    cancelled: "لم يتم خصم أي مبلغ. يمكنك العودة إلى رابط الدفع في بريدك والمحاولة مرة أخرى."
  },
  en: {
    title: "Subscription",
    summary: "Status of your payment.",
    paidTitle: "Payment successful",
    paid: "Thank you. Your system keeps running, and if it was paused it is reopened within moments. A confirmation email follows.",
    cancelledTitle: "Payment not completed",
    cancelled: "You were not charged. Use the payment link in your email to try again."
  }
};

export default async function TrialStatusPage({ params, searchParams }: Props) {
  const resolved = await resolveTrialParams(params);
  if (!resolved) notFound();

  const { market, locale } = resolved;
  const { state } = await searchParams;
  const t = copy[locale];
  const paid = state === "paid";

  return (
    <TrialShell market={market} locale={locale} title={t.title} summary={t.summary}>
      <div className={p.done2} role="status">
        <svg className={p.check} viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" /><path d={paid ? "M14 27l8 8 16-17" : "M18 18l16 16M34 18L18 34"} /></svg>
        <h2>{paid ? t.paidTitle : t.cancelledTitle}</h2>
        <p>{paid ? t.paid : t.cancelled}</p>
      </div>
    </TrialShell>
  );
}
