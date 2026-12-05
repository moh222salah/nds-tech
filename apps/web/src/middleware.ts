import { NextRequest, NextResponse } from "next/server";

const supportedMarkets = new Set(["sa", "eg"]);
const supportedLocales = new Set(["ar", "en"]);

function getRedirectEndpoint(): string | null {
  const configuredBase = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configuredBase) return null;

  const base = configuredBase.replace(/\/+$/, "");
  if (base.endsWith("/api/v1")) return base + "/public/redirect";
  if (base.endsWith("/api")) return base + "/v1/public/redirect";
  return base + "/api/v1/public/redirect";
}

/** Public paths that may carry a redirect rule, including legacy WordPress URLs. */
function getRedirectPath(request: NextRequest): string | null {
  const { pathname, searchParams } = request.nextUrl;
  if (/^\/(?:admin|api)(?:\/|$)/.test(pathname) || pathname === "/robots.txt" || pathname === "/sitemap.xml") {
    return null;
  }

  if (pathname === "/") {
    for (const key of ["p", "page_id"]) {
      const id = searchParams.get(key);
      if (id && /^\d+$/.test(id)) return `/?${key}=${id}`;
    }
  }

  return pathname;
}

const redirectCache = new Map<string, { at: number; status: number; body: string }>();

/** The redirect lookup runs on every page view; remember answers briefly so it stops costing an API round trip. */
async function cachedRedirectLookup(url: URL): Promise<Response> {
  const key = url.toString();
  const hit = redirectCache.get(key);
  if (hit && Date.now() - hit.at < (hit.status === 503 ? 15000 : 60000)) {
    return new Response(hit.body || null, { status: hit.status, headers: { "Content-Type": "application/json" } });
  }
  let status = 503;
  let body = "";
  try {
    const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(2000) });
    status = response.status;
    body = await response.text();
  } catch { /* API unreachable: remember briefly so requests do not each wait for the timeout */ }
  if (redirectCache.size > 500) redirectCache.clear();
  redirectCache.set(key, { at: Date.now(), status, body });
  return new Response(body || null, { status, headers: { "Content-Type": "application/json" } });
}

export async function middleware(request: NextRequest) {
  const legacy = request.nextUrl.pathname.match(/^\/(?:sa|eg)(\/.*)?$/);
  const hasCanonicalMarketLocale = /^\/(?:sa|eg)\/(?:ar|en)(?:\/|$)/.test(request.nextUrl.pathname);
  if (legacy && !hasCanonicalMarketLocale) {
    const target = request.nextUrl.clone();
    target.pathname = legacy[1] ?? "/";
    return NextResponse.redirect(target, 307);
  }

  const segments = request.nextUrl.pathname.split("/");
  const market = segments[1];
  const locale = segments[2];

  const redirectPath = getRedirectPath(request);
  const endpoint = redirectPath ? getRedirectEndpoint() : null;
  if (redirectPath && endpoint) {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("path", redirectPath);
      const response = await cachedRedirectLookup(url);

      if (response.ok) {
        const payload = await response.json() as {
          data?: { destination?: string; status_code?: number };
        };
        const destination = payload.data?.destination;
        const status = payload.data?.status_code === 302 ? 302 : 301;
        if (destination) {
          return NextResponse.redirect(new URL(destination, request.url), status);
        }
      }
    } catch {
      // Keep the website available if the redirect service is temporarily unavailable.
    }
  }

  const path = request.nextUrl.pathname;
  const isLocalizedMarketPath = /^\/(?:sa|eg)\/(?:ar|en)(?:\/|$)/.test(path);
  if (!isLocalizedMarketPath && !/^\/(?:admin|api|_next)(?:\/|$)/.test(path) && !/\.[a-z0-9]+$/i.test(path)) {
    const english = path === "/en" || path.startsWith("/en/");
    const rest = english ? path.slice(3) : path;
    const target = request.nextUrl.clone();
    target.pathname = `/sa/${english ? "en" : "ar"}${rest === "/" ? "" : rest}`;
    const siteHeaders = new Headers(request.headers);
    siteHeaders.set("x-nds-market", "sa");
    siteHeaders.set("x-nds-locale", english ? "en" : "ar");
    return NextResponse.rewrite(target, { request: { headers: siteHeaders } });
  }

  const requestHeaders = new Headers(request.headers);
  if (supportedMarkets.has(market) && supportedLocales.has(locale)) {
    requestHeaders.set("x-nds-market", market);
    requestHeaders.set("x-nds-locale", locale);
  } else {
    requestHeaders.set("x-nds-market", "sa");
    requestHeaders.set("x-nds-locale", "en");
  }

  return NextResponse.next({
    request: { headers: requestHeaders }
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
