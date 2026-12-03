import { getPublicSite, type LocaleCode, type MarketCode, type PublicSiteContent } from "@/lib/content-api";

const variants: Array<[string, MarketCode, LocaleCode]> = [
  ["ar-SA", "sa", "ar"],
  ["en-SA", "sa", "en"],
  ["ar-EG", "eg", "ar"],
  ["en-EG", "eg", "en"]
];

/** hreflang for pages that exist in every market and language. */
export function getStaticAlternates(path: string): Record<string, string> {
  return Object.fromEntries(variants.map(([tag, market, locale]) => [tag, `/${market}/${locale}${path}`]));
}

const locales: LocaleCode[] = ["ar", "en"];

/** The site has no market in its URLs: Arabic lives at the root and English under /en. */
export function publicPathOfRoute(route: string): string | null {
  const match = /^\/(?:sa|eg)\/(ar|en)(\/.*)?$/.exec(route);
  if (!match) return null;
  const rest = match[2] ?? "";
  return match[1] === "en" ? "/en" + rest : rest || "/";
}

/** hreflang for the home page, limited to the languages that have published content. */
export async function getHomeAlternates(): Promise<Record<string, string>> {
  const results = await Promise.all(locales.map((locale) => getPublicSite("sa", locale)));
  const ready = locales.filter((_, index) => results[index].kind === "ready");
  return {
    ...Object.fromEntries(ready.map((locale) => [locale, locale === "en" ? "/en" : "/"])),
    ...(ready.includes("ar") ? { "x-default": "/" } : {})
  };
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
