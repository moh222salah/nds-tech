import Tilt3D from "./tilt-3d";
import SiteFooter from "./site-footer";
import HeroDepth from "./hero-depth";
import type { Metadata } from "next";
import { ndsTitle } from "@/lib/page-title";
import { notFound } from "next/navigation";
import { Fragment, type CSSProperties } from "react";
import { getPublicContent, getPublicSite, type LocaleCode, type MarketCode, type PublicContentItem } from "@/lib/content-api";
import styles from "./page.module.css";
import home from "./home.module.css";
import HomeHeader from "./home-header";
import HomeMotion from "./home-motion";
import SolutionsGrid from "./solutions-grid";
import SectorShowcase from "./sector-showcase";
import Journey from "./journey";
import { footerLists, ticker } from "./home-content";
import { About, Faq, ImpactNumbers, MobileApps, Offices, Stories } from "./home-sections";
import ContactForm from "./contact-form";
import HeroGlobe from "./hero-globe";
import HeroBackdrop from "./hero-backdrop";
import { getHeroAppearance } from "@/lib/appearance-store";
import { heroVars } from "@/lib/appearance-shared";
import "./hero-appearance.css";
import "./site-polish.css";
import SiteFx from "./site-fx";
import "./nds-fx.css";
import HeroStage from "./hero-stage";
import HeroRotator from "./hero-rotator";
import SectionFx from "./section-fx";
import SectionFx2 from "./section-fx2";
import "./nds-v7.css";
import { Certifications, Clients, PosSection } from "./new-sections";
import FxLayer from "./fx";
import "./mobile-polish.css";
import "./hero-mobile.css";
import MobileFx from "./mobile-fx";
import "./hero-mobile-content.css";
import "./perf-mobile.css";
import "./hero-fit.css";
import WhyNds from "./why-nds";
import { sectionContent } from "@/lib/site-sections";
import ErpShowcase from "./erp-showcase";
import { getHomeAlternates, organizationJsonLd } from "@/lib/seo";

type RouteParams = {
  market: string;
  locale: string;
};

type PageProps = {
  params: Promise<RouteParams>;
};

function isMarket(value: string): value is MarketCode {
  return value === "sa" || value === "eg";
}

function isLocale(value: string): value is LocaleCode {
  return value === "ar" || value === "en";
}

const unavailableCopy = {
  ar: {
    title: "المحتوى غير متاح حاليًا",
    body: "لم يتم ربط محتوى هذا السوق واللغة بعد. لن نعرض ترجمة بديلة تلقائيًا."
  },
  en: {
    title: "Content is not available yet",
    body: "Content for this market and language has not been connected yet. We will not silently substitute another language."
  }
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { market, locale } = await params;
  if (!isMarket(market) || !isLocale(locale)) return { title: "NDS Technology" };

  const result = await getPublicSite(market, locale);
  if (result.kind === "ready") {
    return {
      title: result.data.hero?.seo_title || ndsTitle(result.data.hero?.title || "Home"),
      description: result.data.hero?.seo_description || result.data.hero?.summary,
      alternates: { canonical: locale === "en" ? "/en" : "/", languages: await getHomeAlternates() },
      openGraph: {
        type: "website",
        siteName: result.data.brand_name || "NDS Technology",
        locale: locale === "ar" ? "ar_AR" : "en_US",
        url: locale === "en" ? "/en" : "/",
        title: result.data.hero?.seo_title || result.data.hero?.title || result.data.brand_name || "NDS Technology",
        description: result.data.hero?.seo_description || result.data.hero?.summary
      },
      twitter: {
        card: "summary",
        title: result.data.hero?.seo_title || result.data.hero?.title || "NDS Technology",
        description: result.data.hero?.seo_description || result.data.hero?.summary
      }
    };
  }

  return {
    title: ndsTitle("Home"),
    robots: { index: false, follow: false }
  };
}

export default async function LocalizedHomePage({ params }: PageProps) {
  const { market, locale } = await params;
  if (!isMarket(market) || !isLocale(locale)) notFound();

  const result = await getPublicSite(market, locale);
  const direction = locale === "ar" ? "rtl" : "ltr";

  if (result.kind !== "ready") {
    const copy = unavailableCopy[locale];
    return (
      <main className={styles.site} lang={locale} dir={direction}>
        <section className={styles.unavailable}>
          <a className={styles.logo} href="/">NDS<span>.</span></a>
          <p className={styles.eyebrow}>NDS TECHNOLOGY · {market.toUpperCase()}</p>
          <h1>{copy.title}</h1>
          <p>{copy.body}</p>
        </section>
      </main>
    );
  }

  const site = result.data;
  const hero = site.hero!;
  const [services, industries, projects, articles] = await Promise.all([
    getPublicContent("services", market, locale),
    getPublicContent("industries", market, locale),
    getPublicContent("projects", market, locale),
    getPublicContent("articles", market, locale)
  ]);

  const isArabic = locale === "ar";
  const base = `/${market}/${locale}`;
  const proposal = `${base}/request-proposal`;
  const settings = site.site_settings;
  // Highlights the last words of the headline; the text itself stays the CMS title.
  const look = await getHeroAppearance(market);
  const copyOver = look.texts[locale];
  const heroTitle = copyOver.title.trim() || hero.title;
  const heroSummary = copyOver.summary.trim() || hero.summary;
  const heroEyebrow = copyOver.eyebrow.trim() || hero.eyebrow;
  const words = heroTitle.split(" ");
  const mvLook = look.mobile;
  const mvText = mvLook.texts[locale];
  const mvEyebrow = mvText.eyebrow.trim();
  const mvTitle = mvText.title.trim();
  const mvSummary = mvText.summary.trim();
  const mvPrimary = mvText.primaryCta.trim();
  const mvSecondary = mvText.secondaryCta.trim();
  const mvWords = mvTitle.split(" ");
  const mvPrimaryHref = hero.primary_cta_label && hero.primary_cta_url ? hero.primary_cta_url : proposal;

  return (
    <main className={`${styles.site} ${home.page}`} lang={locale} dir={direction} data-home>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd(site, `/${market}/${locale}`) }} />
      <HomeHeader market={market} locale={locale} brand={site.brand_name ?? "NDS"} navigation={site.navigation ?? []} />
      <section className={home.hero} id="top" data-hero style={heroVars(look, direction === "rtl") as CSSProperties}>
        <HeroBackdrop look={look} />
        {mvLook.fx && <MobileFx />}
        <div className={home.spot} aria-hidden="true" />
        <HeroStage market={market} locale={locale} />
        <div className={home.aurora} data-hx="aurora" aria-hidden="true" />
        <div className={home.heroInner}>
          <div className={home.heroText}>
            {heroEyebrow && <p className={home.badge} data-hx="badge" data-vp={mvEyebrow ? "d" : undefined}>{heroEyebrow}</p>}
            {mvEyebrow && <p className={home.badge} data-hx="badge" data-vp="m">{mvEyebrow}</p>}
            <h1 data-hx="title" data-vp={mvTitle ? "d" : undefined}>
              {words.map((word, index) => (
                <Fragment key={index}>
                  <span className={index >= Math.ceil(words.length / 2) ? home.accentWord : home.word} data-accent={index >= Math.ceil(words.length / 2) ? "" : undefined} style={{ animationDelay: `${index * 70}ms` }}>{word}</span>
                  {index < words.length - 1 ? " " : ""}
                </Fragment>
              ))}
            </h1>
            {mvTitle && (
              <h1 data-hx="title" data-vp="m">
                {mvWords.map((word, index) => (
                  <Fragment key={index}>
                    <span className={index >= Math.ceil(mvWords.length / 2) ? home.accentWord : home.word} data-accent={index >= Math.ceil(mvWords.length / 2) ? "" : undefined} style={{ animationDelay: `${index * 70}ms` }}>{word}</span>
                    {index < mvWords.length - 1 ? " " : ""}
                  </Fragment>
                ))}
              </h1>
            )}
            <HeroRotator market={market} locale={locale} />
            <p className={home.lead} data-hx="lead" data-vp={mvSummary ? "d" : undefined}>{heroSummary}</p>
            {mvSummary && <p className={home.lead} data-hx="lead" data-vp="m">{mvSummary}</p>}
            {site.tagline && <p className={home.tagline} data-hx="tagline">{site.tagline}</p>}
            <div className={home.actions}>
              {hero.primary_cta_label && hero.primary_cta_url
                ? <a className={home.primary} data-hx="primary" href={hero.primary_cta_url} data-vp={mvPrimary ? "d" : undefined} data-magnetic>{copyOver.primaryCta.trim() || hero.primary_cta_label}</a>
                : <a className={home.primary} data-hx="primary" href={proposal} data-vp={mvPrimary ? "d" : undefined} data-magnetic>{copyOver.primaryCta.trim() || (isArabic ? "ناقش احتياجات شركتك" : "Discuss your needs")}</a>}
              <a className={home.secondary} data-hx="secondary" href="#erp-demo" data-vp={mvSecondary ? "d" : undefined} data-magnetic>{copyOver.secondaryCta.trim() || (isArabic ? "استكشف حلول ERP" : "Explore ERP solutions")}</a>
            {mvPrimary && <a className={home.primary} data-hx="primary" href={mvPrimaryHref} data-vp="m" data-magnetic>{mvPrimary}</a>}
            {mvSecondary && <a className={home.secondary} data-hx="secondary" href="#erp-demo" data-vp="m" data-magnetic>{mvSecondary}</a>}
            </div>
            <ul className={home.trust}>
              {ticker[market].slice(0, 4).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <HeroGlobe locale={locale} />
        </div>
        <a className={home.cue} href="#about" aria-label={isArabic ? "انزل للأسفل" : "Scroll down"}><i /></a>
        <div className={home.ticker} data-hx="ticker" dir="ltr" aria-hidden="true">
          <div>
            {[0, 1].map((copy) => <ul key={copy}>{ticker[market].map((item) => <li key={item}>{item}</li>)}</ul>)}
          </div>
        </div>
      </section>
      {site.body_content && <section className={styles.detailBody}>{site.body_content}</section>}
      <ImpactNumbers locale={locale} />
      <About locale={locale} content={sectionContent(settings, "about")} />
      <ErpShowcase market={market} locale={locale} content={sectionContent(settings, "erp")} />
      <SolutionsGrid market={market} locale={locale} content={sectionContent(settings, "solutions")} />
      <FxLayer />
      <PosSection market={market} locale={locale} content={sectionContent(settings, "pos")} />
      <ContentSection id="services" title={isArabic ? "خدماتنا وحلولنا" : "Services & Solutions"} items={services} market={market} locale={locale} collection="services" />
      <WhyNds locale={locale} content={sectionContent(settings, "why")} />
      <Journey locale={locale} content={sectionContent(settings, "journey")} />
      {projects.length === 0 && <Stories market={market} locale={locale} content={sectionContent(settings, "stories")} />}
      <ContentSection id="projects" title={isArabic ? "مشروعات مختارة" : "Selected Projects"} items={projects} market={market} locale={locale} collection="projects" />
      <Clients market={market} locale={locale} content={sectionContent(settings, "clients")} />
      <SectorShowcase market={market} locale={locale} />
      <ContentSection id="industries" title={isArabic ? "القطاعات التي نخدمها" : "Industries"} items={industries} market={market} locale={locale} collection="industries" />
      <Certifications market={market} locale={locale} content={sectionContent(settings, "certifications")} />
      <MobileApps market={market} locale={locale} content={sectionContent(settings, "apps")} />
      <Faq market={market} locale={locale} content={sectionContent(settings, "faq")} />
      <ContentSection id="articles" title={isArabic ? "الأخبار والرؤى" : "News & Insights"} items={articles} market={market} locale={locale} collection="articles" />
      <section className={home.finale} aria-labelledby="finale-title">
        <div className={home.finaleCard} data-reveal data-spot>
          <h2 id="finale-title">{isArabic ? "لديك عمليات معقدة أو أنظمة غير مترابطة؟" : "Complex operations or disconnected systems?"}</h2>
          <p>{isArabic ? "ابدأ بمناقشة التحدي وسنحدد معك المسار التقني الأنسب. اختر سوقك وأرسل احتياجك لجلسة استشارية وعرض حي مجانًا." : "Start with the challenge and we will map the right path with you. Choose your market for a free consultation and live demo."}</p>
          <div className={home.marketCards}>
            {(["sa", "eg"] as const).map((code) => (
              <a href={`/${code}/${locale}/request-proposal`} key={code} aria-current={code === market ? "true" : undefined}>
                <strong>{code === "sa" ? (isArabic ? "السعودية" : "Saudi Arabia") : (isArabic ? "مصر" : "Egypt")}</strong>
                <span dir="ltr">{code === "sa" ? "SAR · ZATCA" : "EGP · ETA"}</span>
                <em>{isArabic ? "اطلب عرض سعر" : "Request a proposal"}</em>
              </a>
            ))}
          </div>
          {settings?.whatsapp_url && <a className={home.secondary} href={settings.whatsapp_url} target="_blank" rel="noreferrer">{isArabic ? "تحدث معنا عبر واتساب" : "Chat with us on WhatsApp"}</a>}
          <Offices market={market} locale={locale} />
        </div>
      </section>
      <ContactForm market={market} locale={locale} content={sectionContent(settings, "contact")} />
      <SiteFooter locale={locale} brand={site.brand_name} settings={settings} footerText={site.footer_text} />
      <HomeMotion />
      <HeroDepth />
      <Tilt3D />
      <SiteFx />
      <SectionFx />
      <SectionFx2 locale={locale} />
    </main>
  );
}


function ContentSection({ id, title, items, market, locale, collection }: { id: string; title: string; items: PublicContentItem[]; market: MarketCode; locale: LocaleCode; collection: "services" | "industries" | "projects" | "articles" }) {
  if (items.length === 0) return null;

  return (
    <section className={styles.contentSection} id={id} data-reveal>
      <div className={styles.contentSectionHead}><h2><a href={`/${market}/${locale}/${collection}`}>{title}</a></h2><span>{String(items.length).padStart(2, "0")}</span></div>
      <div className={styles.contentGrid}>
        {items.map((item) => (
          <article className={styles.contentCard} key={item.id}>
            {item.image && <img className={styles.cardImage} src={item.image.url} alt={item.image.alt} loading="lazy" />}
            <span>{item.featured ? "FEATURED" : item.kind.toUpperCase()}</span>
            <h3><a href={`/${market}/${locale}/${collection}/${item.slug}`}>{item.title}</a></h3>
            {item.summary && <p>{item.summary}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
