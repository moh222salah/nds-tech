import { getPublicSite } from "@/lib/content-api";
import { SiteShell, siteMetadata } from "@/lib/site-shell";
import MobileNav from "./mobile-nav";
import ProposalModal from "./request-proposal/proposal-modal";
import TrialModal from "./free-trial/trial-modal";
import WhatsAppFloat from "./whatsapp-float";
import "./day-theme.css";

export const generateMetadata = siteMetadata;

/** Public pages are the same for every visitor; they are regenerated at most once a minute,
 *  and an admin publish revalidates them immediately. */
export const revalidate = 60;

/** The site serves exactly these four market and language pairs, so they can be generated ahead of
 *  time and served from the cache instead of being rendered for every visitor. */
export function generateStaticParams() {
  return [
    { market: "sa", locale: "ar" },
    { market: "sa", locale: "en" },
    { market: "eg", locale: "ar" },
    { market: "eg", locale: "en" }
  ];
}

type Props = { children: React.ReactNode; params: Promise<{ market: string; locale: string }> };

/** Root layout for the public site: it owns the document, and takes lang and dir from the route
 *  params so the served HTML is already correct for crawlers and link previews. */
export default async function PublicRootLayout({ children, params }: Props) {
  const { market, locale } = await params;
  const valid = (market === "sa" || market === "eg") && (locale === "ar" || locale === "en");
  const lang = locale === "ar" ? "ar" : "en";
  const dir = locale === "ar" ? "rtl" : "ltr";

  if (!valid) {
    return (
      <SiteShell lang={lang} dir={dir}>
        {children}
      </SiteShell>
    );
  }

  const result = await getPublicSite(market, locale);
  const site = result.kind === "ready" ? result.data : null;

  return (
    <SiteShell lang={lang} dir={dir}>
      {children}
      <MobileNav market={market} locale={locale} navigation={site?.navigation ?? []} whatsapp={site?.site_settings?.whatsapp_url} />
      <ProposalModal market={market} locale={locale} />
      <TrialModal market={market} locale={locale} />
      <WhatsAppFloat locale={locale} />
    </SiteShell>
  );
}
