import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrialShell, { resolveTrialParams } from "../trial-shell";
import PayClient from "./pay-client";

type Props = { params: Promise<{ market: string; locale: string }>; searchParams: Promise<{ token?: string }> };

export const metadata: Metadata = { title: "NDS Technology", robots: { index: false, follow: false } };

const copy = {
  ar: { title: "الاشتراك والاستمرار", summary: "ستنتقل إلى صفحة الدفع الآمنة. بعد الدفع يعمل نظامك دون انقطاع." },
  en: { title: "Subscribe and continue", summary: "You are taken to the secure payment page. After paying, your system keeps running without interruption." }
};

export default async function PayTrialPage({ params, searchParams }: Props) {
  const resolved = await resolveTrialParams(params);
  if (!resolved) notFound();

  const { market, locale } = resolved;
  const { token } = await searchParams;
  return (
    <TrialShell market={market} locale={locale} title={copy[locale].title} summary={copy[locale].summary}>
      <PayClient locale={locale} token={token ?? ""} />
    </TrialShell>
  );
}
