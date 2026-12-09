import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStaticAlternates } from "@/lib/seo";
import TrialShell, { resolveTrialParams } from "./trial-shell";
import TrialForm from "./trial-form";

type Props = { params: Promise<{ market: string; locale: string }> };

const copy = {
  ar: {
    title: "جرّب النظام مجانًا لمدة 10 أيام",
    summary: "سجّل بياناتك وسنجهّز لك نظامًا تجريبيًا خاصًا بشركتك. بعد 10 أيام تشترك للاستمرار، وإلا يتوقف النظام تلقائيًا.",
    points: ["نظام خاص بشركتك وبياناتك", "لا حاجة لبطاقة دفع للبدء", "رابط الدخول يصلك على بريدك بعد التأكيد"]
  },
  en: {
    title: "Try the system free for 10 days",
    summary: "Register your details and we set up a private trial system for your company. After 10 days you subscribe to continue, otherwise the system pauses automatically.",
    points: ["A private system for your company and data", "No payment card needed to start", "Your sign-in link arrives by email after confirmation"]
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = await resolveTrialParams(params);
  if (!resolved) return { title: "NDS Technology", robots: { index: false, follow: false } };

  const path = `/${resolved.market}/${resolved.locale}/free-trial`;
  const title = `${copy[resolved.locale].title} | NDS Technology`;
  return {
    title,
    description: copy[resolved.locale].summary,
    alternates: { canonical: path, languages: getStaticAlternates("/free-trial") },
    openGraph: { type: "website", url: path, title, locale: resolved.locale === "ar" ? "ar_AR" : "en_US" }
  };
}

export default async function FreeTrialPage({ params }: Props) {
  const resolved = await resolveTrialParams(params);
  if (!resolved) notFound();

  const { market, locale } = resolved;
  return (
    <TrialShell market={market} locale={locale} title={copy[locale].title} summary={copy[locale].summary} points={copy[locale].points}>
      <TrialForm market={market} locale={locale} />
    </TrialShell>
  );
}
