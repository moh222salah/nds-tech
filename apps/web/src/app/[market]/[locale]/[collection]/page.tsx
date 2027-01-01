import type { Metadata } from "next";
import { ndsTitle } from "@/lib/page-title";
import { notFound } from "next/navigation";
import { getPublicContent, getPublicSite } from "@/lib/content-api";
import { getStaticAlternates } from "@/lib/seo";
import styles from "../page.module.css";
import HomeHeader from "../home-header";
import SiteFooter from "../site-footer";
import ThemeToggle from "../theme-toggle";

type Market = "sa" | "eg";
type Locale = "ar" | "en";
type PublicPage = {
  id: number;
  slug: string;
  type: string;
  brand_name?: string;
  navigation?: Array<{ label: string; href: string }>;
  title: string;
  summary?: string | null;
  body?: Record<string, unknown> | null;
  seo_title?: string | null;
  seo_description?: string | null;
  footer_text?: string | null;
  site_settings?: Record<string, string | undefined>;
};

type Params = { market: string; locale: string; collection: string };
type Props = { params: Promise<Params> };

function validMarket(value: string): value is Market {
  return value === "sa" || value === "eg";
}

function validLocale(value: string): value is Locale {
  return value === "ar" || value === "en";
}

async function loadPage(market: Market, locale: Locale, slug: string): Promise<PublicPage | null> {
  const configuredBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configuredBase || slug === "home") return null;

  const base = configuredBase.replace(/\/+$/, "");
  const endpoint = base.endsWith("/api/v1")
    ? base + "/public/pages/" + encodeURIComponent(slug)
    : base.endsWith("/api")
      ? base + "/v1/public/pages/" + encodeURIComponent(slug)
      : base + "/api/v1/public/pages/" + encodeURIComponent(slug);
  const url = new URL(endpoint);
  url.searchParams.set("market", market);
  url.searchParams.set("locale", locale);

  try {
    const response = await fetch(url, { headers: { Accept: "application/json" }, next: { revalidate: 30 } });
    if (!response.ok) return null;
    const payload = await response.json() as { data?: PublicPage };
    return payload.data && typeof payload.data.title === "string" ? payload.data : null;
  } catch {
    return null;
  }
}

const collections = {
  services: { ar: "خدماتنا وحلولنا", en: "Services & Solutions" },
  industries: { ar: "القطاعات التي نخدمها", en: "Industries" },
  projects: { ar: "مشروعات مختارة", en: "Selected Projects" },
  articles: { ar: "الأخبار والرؤى", en: "News & Insights" }
};
type Collection = keyof typeof collections;

function validCollection(value: string): value is Collection {
  return Object.prototype.hasOwnProperty.call(collections, value);
}

async function resolve(params: Props["params"]) {
  const { market, locale, collection } = await params;
  if (!validMarket(market) || !validLocale(locale)) return null;
  if (validCollection(collection)) return null;
  const page = await loadPage(market, locale, collection);
  return page ? { market, locale, page } : null;
}

async function resolveListing(params: Props["params"]) {
  const { market, locale, collection } = await params;
  if (!validMarket(market) || !validLocale(locale) || !validCollection(collection)) return null;
  const [items, site] = await Promise.all([
    getPublicContent(collection, market, locale),
    getPublicSite(market, locale)
  ]);
  return {
    market,
    locale,
    collection,
    items,
    site: site.kind === "ready" ? site.data : null,
    title: collections[collection][locale]
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await resolveListing(params);
  if (listing) {
    const path = `/${listing.market}/${listing.locale}/${listing.collection}`;
    const title = listing.title + " | " + (listing.site?.brand_name || "NDS Technology");
    return {
      title: ndsTitle(listing.title),
      alternates: { canonical: path },
      openGraph: { type: "website", url: path, title, locale: listing.locale === "ar" ? "ar_AR" : "en_US" },
      ...(listing.items.length === 0 ? { robots: { index: false, follow: true } } : {})
    };
  }

  const resolved = await resolve(params);
  if (!resolved) return { title: "NDS Technology", robots: { index: false, follow: false } };

  return {
    title: resolved.page.seo_title || ndsTitle(resolved.page.title),
    description: resolved.page.seo_description || resolved.page.summary || undefined,
    alternates: { canonical: `/${resolved.market}/${resolved.locale}/${resolved.page.slug}`, languages: getStaticAlternates(`/${resolved.page.slug}`) },
    openGraph: {
      type: "website",
      siteName: resolved.page.brand_name || "NDS Technology",
      locale: resolved.locale === "ar" ? "ar_AR" : "en_US",
      url: `/${resolved.market}/${resolved.locale}/${resolved.page.slug}`,
      title: resolved.page.seo_title || resolved.page.title,
      description: resolved.page.seo_description || resolved.page.summary || undefined
    },
    twitter: {
      card: "summary",
      title: resolved.page.seo_title || resolved.page.title,
      description: resolved.page.seo_description || resolved.page.summary || undefined
    }
  };
}

export default async function LocalizedContentPage({ params }: Props) {
  const listing = await resolveListing(params);
  if (listing) return <CollectionListing {...listing} />;

  const resolved = await resolve(params);
  if (!resolved) notFound();

  const { market, locale, page } = resolved;
  const direction = locale === "ar" ? "rtl" : "ltr";
  const body = page.body ?? {};
  const content = typeof body.content === "string"
    ? body.content
    : typeof body.text === "string"
      ? body.text
      : null;
  const sections = Array.isArray(body.sections)
    ? body.sections.filter((section): section is { heading?: string; content?: string } =>
        Boolean(section && typeof section === "object"))
    : [];

  return (
    <main className={styles.site} lang={locale} dir={direction}>
      <HomeHeader locale={locale} brand={page.brand_name || "NDS Technology"} solid />
      <article className={styles.detail}>
        <p className={styles.eyebrow}>{page.type.toUpperCase()} · {market.toUpperCase()}</p>
        <h1>{page.title}</h1>
        {page.summary && <p className={styles.summary}>{page.summary}</p>}
        {content && <div className={styles.detailBody}>{content}</div>}
        {sections.map((section, index) => (
          <section className={styles.detailBody} key={index}>
            {section.heading && <h2>{section.heading}</h2>}
            {section.content && <p>{section.content}</p>}
          </section>
        ))}
      </article>
      <SiteFooter market={market} locale={locale} brand={page.brand_name} settings={page.site_settings as Parameters<typeof SiteFooter>[0]["settings"]} footerText={page.footer_text} />
    </main>
  );
}

function CollectionListing({ market, locale, collection, items, site, title }: NonNullable<Awaited<ReturnType<typeof resolveListing>>>) {
  const home = "/" + market + "/" + locale;

  return (
    <main className={styles.site} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <HomeHeader locale={locale} brand={site?.brand_name || "NDS Technology"} solid />
      <section className={styles.contentSection}>
        <div className={styles.contentSectionHead}><h1>{title}</h1></div>
        {items.length === 0 ? (
          <p className={styles.summary}>{locale === "ar" ? "لا يوجد محتوى منشور حاليًا." : "There is no published content yet."}</p>
        ) : (
          <div className={styles.contentGrid}>
            {items.map((item) => (
              <article className={styles.contentCard} key={item.id}>
                {item.image && <img className={styles.cardImage} src={item.image.url} alt={item.image.alt} loading="lazy" />}
                <h3><a href={home + "/" + collection + "/" + item.slug}>{item.title}</a></h3>
                {item.summary && <p>{item.summary}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
      <SiteFooter market={market} locale={locale} brand={site?.brand_name} settings={site?.site_settings} footerText={site?.footer_text} />
    </main>
  );
}
