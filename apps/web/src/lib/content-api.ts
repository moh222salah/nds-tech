export type MarketCode = "sa" | "eg";
export type LocaleCode = "ar" | "en";

import { fallbackSite } from "./fallback-site";

/** A slow or sleeping API must not keep a visitor waiting on a blank screen. */
const API_TIMEOUT_MS = 4000;

export interface PublicNavigationItem {
  label: string;
  href: string;
}

export interface PublicSiteContent {
  brand_name?: string;
  tagline?: string;
  navigation?: PublicNavigationItem[];
  body_content?: string | null;
  hero?: {
    eyebrow?: string;
    title: string;
    summary: string;
    seo_title?: string | null;
    seo_description?: string | null;
    primary_cta_label?: string;
    primary_cta_url?: string;
  };
  footer_text?: string;
  site_settings?: {
    contact_email?: string;
    contact_phone?: string;
    address?: string;
    whatsapp_url?: string;
    linkedin_url?: string;
    instagram_url?: string;
    sections?: unknown;
  };
}

export type PublicSiteResult =
  | { kind: "ready"; data: PublicSiteContent; fallback?: boolean }
  | { kind: "unconfigured" }
  | { kind: "unavailable"; status?: number };

function getApiEndpoint(): string | null {
  const configuredBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configuredBase) return null;

  const base = configuredBase.replace(/\/+$/, "");
  if (base.endsWith("/api/v1")) return `${base}/public/site`;
  if (base.endsWith("/api")) return `${base}/v1/public/site`;
  return `${base}/api/v1/public/site`;
}

export async function getPublicSite(
  market: MarketCode,
  locale: LocaleCode
): Promise<PublicSiteResult> {
  const result = await fetchPublicSite(market, locale);
  if (result.kind === "ready") return result;

  console.warn(`[content-api] using built-in content for ${market}/${locale}: ${result.kind}${"status" in result && result.status ? ` ${result.status}` : ""}`);
  return { kind: "ready", data: fallbackSite(market, locale), fallback: true };
}

async function fetchPublicSite(
  market: MarketCode,
  locale: LocaleCode
): Promise<PublicSiteResult> {
  const endpoint = getApiEndpoint();
  if (!endpoint) return { kind: "unconfigured" };

  const url = new URL(endpoint);
  url.searchParams.set("market", market);
  url.searchParams.set("locale", locale);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS)
    });

    if (!response.ok) return { kind: "unavailable", status: response.status };

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") {
      return { kind: "unavailable", status: response.status };
    }

    const record = payload as Record<string, unknown>;
    const candidate = (record.data ?? payload) as Partial<PublicSiteContent>;
    if (
      typeof candidate !== "object" ||
      !candidate ||
      !candidate.hero ||
      typeof candidate.hero.title !== "string" ||
      typeof candidate.hero.summary !== "string"
    ) {
      return { kind: "unavailable", status: response.status };
    }

    return { kind: "ready", data: candidate as PublicSiteContent };
  } catch {
    return { kind: "unavailable" };
  }
}

export interface PublicImage {
  url: string;
  alt: string;
  width?: number | null;
  height?: number | null;
}

export interface PublicContentItem {
  id: number;
  slug: string;
  kind: string;
  featured: boolean;
  image?: PublicImage | null;
  title: string;
  summary?: string | null;
  body?: Record<string, unknown> | null;
  seo_title?: string | null;
  seo_description?: string | null;
}

export async function getPublicContent(
  collection: "services" | "industries" | "projects" | "articles",
  market: MarketCode,
  locale: LocaleCode
): Promise<PublicContentItem[]> {
  const siteEndpoint = getApiEndpoint();
  if (!siteEndpoint) return [];

  const endpoint = siteEndpoint.replace(/\/public\/site$/, `/public/${collection}`);
  const url = new URL(endpoint);
  url.searchParams.set("market", market);
  url.searchParams.set("locale", locale);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS)
    });
    if (!response.ok) return [];
    const payload = await response.json() as { data?: PublicContentItem[] };
    return Array.isArray(payload.data) ? payload.data : [];
  } catch {
    return [];
  }
}


export async function getPublicContentItem(
  collection: "services" | "industries" | "projects" | "articles",
  slug: string,
  market: MarketCode,
  locale: LocaleCode
): Promise<PublicContentItem | null> {
  const siteEndpoint = getApiEndpoint();
  if (!siteEndpoint) return null;

  const endpoint = siteEndpoint.replace(/\/public\/site$/, `/public/${collection}/${encodeURIComponent(slug)}`);
  const url = new URL(endpoint);
  url.searchParams.set("market", market);
  url.searchParams.set("locale", locale);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(API_TIMEOUT_MS)
    });
    if (!response.ok) return null;

    const payload = await response.json() as { data?: PublicContentItem };
    const item = payload.data;
    if (!item || typeof item.title !== "string" || typeof item.slug !== "string") return null;
    return item;
  } catch {
    return null;
  }
}
