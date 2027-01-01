import { getPublicSite } from "@/lib/content-api";
import MobileNav from "./mobile-nav";
import ProposalModal from "./request-proposal/proposal-modal";
import TrialModal from "./free-trial/trial-modal";
import WhatsAppFloat from "./whatsapp-float";
import "./day-theme.css";

/** The site serves exactly these four market and language pairs, so they are generated ahead of
 *  time and served from the cache instead of being rendered for every visitor. */
export const revalidate = 60;

export function generateStaticParams() {
  return [
    { market: "sa", locale: "ar" },
    { market: "sa", locale: "en" },
    { market: "eg", locale: "ar" },
    { market: "eg", locale: "en" }
  ];
}

type Props = { children: React.ReactNode; params: Promise<{ market: string; locale: string }> };

export default async function LocalizedLayout({ children, params }: Props) {
  const { market, locale } = await params;
  if ((market !== "sa" && market !== "eg") || (locale !== "ar" && locale !== "en")) return children;

  const result = await getPublicSite(market, locale);
  const site = result.kind === "ready" ? result.data : null;

  return (
    <>
      {children}
      <MobileNav market={market} locale={locale} navigation={site?.navigation ?? []} whatsapp={site?.site_settings?.whatsapp_url} />
      <ProposalModal market={market} locale={locale} />
      <TrialModal market={market} locale={locale} />
      <WhatsAppFloat locale={locale} />
    </>
  );
}
