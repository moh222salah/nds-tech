import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicContent, getPublicContentItem, getPublicSite, type LocaleCode, type MarketCode } from "@/lib/content-api";
import { contentSections, sectionLines, sectionText, type SectionKind } from "@/lib/content-sections";
import { getStaticAlternates } from "@/lib/seo";
import styles from "../../page.module.css";
import HomeHeader from "../../home-header";
import SiteFooter from "../../site-footer";
import ThemeToggle from "../../theme-toggle";

type Props = {
  params: Promise<{ market: string; locale: string; collection: string; slug: string }>;
};

const collections = ["services", "industries", "projects", "articles"] as const;
type Collection = (typeof collections)[number];

const relatedTitles: Record<Collection, { ar: string; en: string }> = {
  services: { ar: "خدمات أخرى", en: "Other services" },
  industries: { ar: "قطاعات أخرى", en: "Other industries" },
  projects: { ar: "مشروعات أخرى", en: "Other projects" },
  articles: { ar: "مقالات أخرى", en: "More articles" }
};

function validMarket(value: string): value is MarketCode {
  return value === "sa" || value === "eg";
}

function validLocale(value: string): value is LocaleCode {
  return value === "ar" || value === "en";
}

function validCollection(value: string): value is Collection {
  return collections.includes(value as Collection);
}

async function resolveItem(params: Props["params"]) {
  const { market, locale, collection, slug } = await params;
  if (!validMarket(market) || !validLocale(locale)) return null;

  if (!validCollection(collection)) return null;

  const item = await getPublicContentItem(collection, slug, market, locale);
  return item ? { market, locale, item, collection } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = await resolveItem(params);
  if (!resolved) return { title: "NDS Technology", robots: { index: false, follow: false } };

  return {
    title: resolved.item.seo_title || resolved.item.title,
    description: resolved.item.seo_description || resolved.item.summary || undefined,
    alternates: { canonical: `/${resolved.market}/${resolved.locale}/${resolved.collection}/${resolved.item.slug}`, languages: getStaticAlternates(`/${resolved.collection}/${resolved.item.slug}`) },
    openGraph: {
      type: resolved.collection === "articles" ? "article" : "website",
      siteName: "NDS Technology",
      locale: resolved.locale === "ar" ? "ar_AR" : "en_US",
      url: `/${resolved.market}/${resolved.locale}/${resolved.collection}/${resolved.item.slug}`,
      title: resolved.item.seo_title || resolved.item.title,
      description: resolved.item.seo_description || resolved.item.summary || undefined,
      ...(resolved.item.image ? { images: [{ url: resolved.item.image.url, alt: resolved.item.image.alt }] } : {})
    },
    twitter: {
      card: resolved.item.image ? "summary_large_image" : "summary",
      ...(resolved.item.image ? { images: [resolved.item.image.url] } : {}),
      title: resolved.item.seo_title || resolved.item.title,
      description: resolved.item.seo_description || resolved.item.summary || undefined
    }
  };
}

export default async function PublicContentDetailPage({ params }: Props) {
  const { market, locale, collection, slug } = await params;
  if (!validMarket(market) || !validLocale(locale)) notFound();

  if (!validCollection(collection)) notFound();

  const item = await getPublicContentItem(collection, slug, market, locale);
  if (!item) notFound();
  const siteResult = await getPublicSite(market, locale);
  const site = siteResult.kind === "ready" ? siteResult.data : null;

  const sections = (contentSections[item.kind as SectionKind] ?? [])
    .map((section) => ({ ...section, text: sectionText(item.body, section.key) }))
    .filter((section) => section.text);
  const related = (await getPublicContent(collection, market, locale))
    .filter((other) => other.slug !== item.slug)
    .slice(0, 3);
  const direction = locale === "ar" ? "rtl" : "ltr";
  const bodyText = typeof item.body?.content === "string"
    ? item.body.content
    : typeof item.body?.text === "string"
      ? item.body.text
      : null;

  return (
    <main className={styles.site} lang={locale} dir={direction}>
      <HomeHeader locale={locale} brand={site?.brand_name || "NDS Technology"} solid />
      <article className={styles.detail}>
        <p className={styles.eyebrow}>{item.kind.toUpperCase()} · {market.toUpperCase()}</p>
        <h1>{item.title}</h1>
        {item.summary && <p className={styles.summary}>{item.summary}</p>}
        {item.image && <img className={styles.detailImage} src={item.image.url} alt={item.image.alt} width={item.image.width ?? undefined} height={item.image.height ?? undefined} />}
        {bodyText && <div className={styles.detailBody}>{bodyText}</div>}
        {sections.map((section) => {
          const List = section.type === "steps" ? "ol" : "ul";
          return (
            <section className={styles.detailSection} key={section.key}>
              <h2>{section[locale]}</h2>
              {section.type === "text"
                ? <p>{section.text}</p>
                : <List className={section.type === "steps" ? styles.detailSteps : styles.detailList}>
                    {sectionLines(section.text).map((line, index) => <li key={index}>{line}</li>)}
                  </List>}
            </section>
          );
        })}
      </article>
      {related.length > 0 && (
        <section className={styles.contentSection}>
          <div className={styles.contentSectionHead}><h2>{relatedTitles[collection][locale]}</h2></div>
          <div className={styles.contentGrid}>
            {related.map((other) => (
              <article className={styles.contentCard} key={other.id}>
                {other.image && <img className={styles.cardImage} src={other.image.url} alt={other.image.alt} loading="lazy" />}
                <h3><a href={`/${market}/${locale}/${collection}/${other.slug}`}>{other.title}</a></h3>
                {other.summary && <p>{other.summary}</p>}
              </article>
            ))}
          </div>
        </section>
      )}
      <section className={styles.proposalBanner}>
        <h2>{locale === "ar" ? "لديك احتياج مشابه؟" : "Have a similar need?"}</h2>
        <a href={`/${market}/${locale}/request-proposal`}>{locale === "ar" ? "اطلب عرض سعر" : "Request a proposal"}</a>
      </section>
      <SiteFooter market={market} locale={locale} brand={site?.brand_name} settings={site?.site_settings} footerText={site?.footer_text} />
    </main>
  );
}
