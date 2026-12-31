import type { LocaleCode, MarketCode, PublicSiteContent } from "@/lib/content-api";

const variants: Array<[string, MarketCode, LocaleCode]> = [
  ["ar-SA", "sa", "ar"],
  ["en-SA", "sa", "en"],
  ["ar-EG", "eg", "ar"],
  ["en-EG", "eg", "en"]
];

/** hreflang for pages that exist in every market and language. */
export function getStaticAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(variants.map(([tag, market, locale]) => [tag, `/${market}/${locale}${path}`])),
    "x-default": `/sa/ar${path}`
  };
}

/** Canonical path for a page of one market and one language. */
export function routePath(market: string, locale: string, path = ""): string {
  return `/${market}/${locale}${path}`;
}

/** Every public page lives under its market and language: /{market}/{locale}/... */
export function publicPathOfRoute(route: string): string | null {
  const match = /^\/(sa|eg)\/(ar|en)(\/.*)?$/.exec(route);
  if (!match) return null;
  return `/${match[1]}/${match[2]}${match[3] ?? ""}`;
}

/** hreflang for the home page: one canonical URL per market and language. */
export function getHomeAlternates(): Record<string, string> {
  return getStaticAlternates("");
}

export function organizationJsonLd(site: PublicSiteContent, path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");

  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.brand_name ?? "NDS Technology",
    url: base ? base + path : undefined,
    email: site.site_settings?.contact_email,
    telephone: site.site_settings?.contact_phone,
    sameAs: [site.site_settings?.linkedin_url, site.site_settings?.instagram_url].filter(Boolean)
  }).replace(/</g, "\\u003c");
}
