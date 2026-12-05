import type { MetadataRoute } from "next";
import { publicPathOfRoute } from "@/lib/seo";

// The site URL and published content are only known at runtime, not while the image is built.
export const dynamic = "force-dynamic";

const coreRoutes = [
  "/sa/ar", "/sa/en", "/eg/ar", "/eg/en",
  "/sa/ar/request-proposal", "/sa/en/request-proposal",
  "/eg/ar/request-proposal", "/eg/en/request-proposal"
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\\/+$/, "");
  if (!base) return [];

  const coreEntries = coreRoutes.map((path) => ({ url: base + path }));
  const apiBase = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!apiBase) return coreEntries;

  const normalized = apiBase.replace(/\\/+$/, "");
  const endpoint = normalized.endsWith("/api/v1")
    ? normalized + "/public/sitemap"
    : normalized.endsWith("/api")
      ? normalized + "/v1/public/sitemap"
      : normalized + "/api/v1/public/sitemap";

  try {
    const response = await fetch(endpoint, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) return coreEntries;
    const payload = await response.json() as { data?: Array<{ path: string; last_modified?: string | null }> };
    const seen = new Set(coreRoutes);
    const published = [...coreEntries];
    published.push(...(payload.data ?? []).flatMap((item) => {
      const path = publicPathOfRoute(item.path);
      if (!path || seen.has(path)) return [];
      seen.add(path);
      return [{ url: base + path, lastModified: item.last_modified ? new Date(item.last_modified) : undefined }];
    }));
    return published;
  } catch {
    return coreEntries;
  }
}
