import type { ReactNode } from "react";
import HomeHeader from "../home-header";
import SiteFooter from "../site-footer";
import { getPublicSite, type LocaleCode, type MarketCode } from "@/lib/content-api";
import styles from "../page.module.css";
import u from "./trial-ui.module.css";
import proposal from "../request-proposal/proposal.module.css";

export async function resolveTrialParams(params: Promise<{ market: string; locale: string }>) {
  const { market, locale } = await params;
  if ((market !== "sa" && market !== "eg") || (locale !== "ar" && locale !== "en")) return null;
  return { market: market as MarketCode, locale: locale as LocaleCode };
}

/** Same page frame as "Request a proposal": header, animated stage, one card, footer. */
export default async function TrialShell({ market, locale, title, summary, points, children }: {
  market: MarketCode;
  locale: LocaleCode;
  title: string;
  summary: string;
  points?: string[];
  children: ReactNode;
}) {
  const result = await getPublicSite(market, locale);
  const site = result.kind === "ready" ? result.data : null;

  return (
    <main className={styles.site} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <HomeHeader locale={locale} brand={site?.brand_name || "NDS Technology"} solid />
      <section className={proposal.stage}>
        <div className={proposal.bg} aria-hidden="true">
          <i className={proposal.grid} />
          <i className={`${proposal.orb} ${proposal.orbA}`} />
          <i className={`${proposal.orb} ${proposal.orbB}`} />
          <i className={`${proposal.orb} ${proposal.orbC}`} />
        </div>
        <div className={proposal.wrap}>
          <div className={proposal.intro}>
            <p className={proposal.kicker}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
            <h1>{title}</h1>
            <p className={proposal.lead}>{summary}</p>
            {points && <ul className={proposal.points}>{points.map((item) => <li key={item}>{item}</li>)}</ul>}
          </div>
          <div className={proposal.card}><div className={u.vars}>{children}</div></div>
        </div>
      </section>
      <SiteFooter market={market} locale={locale} brand={site?.brand_name} settings={site?.site_settings} footerText={site?.footer_text} />
    </main>
  );
}
