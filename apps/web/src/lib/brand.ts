import "server-only";

import { getApiV1Url } from "./admin-session";
import { sanitizeBrand, type Brand } from "./brand-shared";

let downUntil = 0;

/** The uploaded brand (null = use the built-in logo). Short timeout and a brief back-off so an unreachable API never slows pages. */
export async function getBrand(): Promise<Brand | null> {
  const endpoint = getApiV1Url("public/brand");
  if (!endpoint || Date.now() < downUntil) return null;
  try {
    const response = await fetch(endpoint, { headers: { Accept: "application/json" }, next: { revalidate: 60, tags: ["brand"] }, signal: AbortSignal.timeout(1500) });
    if (!response.ok) { downUntil = Date.now() + 15000; return null; }
    const body = await response.json();
    return sanitizeBrand(body?.data);
  } catch {
    downUntil = Date.now() + 15000;
    return null;
  }
}
