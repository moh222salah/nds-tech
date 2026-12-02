import "server-only";

import { cookies, headers } from "next/headers";

export const ADMIN_SESSION_COOKIE = "nds_admin_session";

export type AdminSessionUser = {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
};

export function getApiV1Url(path: string): string | null {
  const configuredBase = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configuredBase) return null;

  const base = configuredBase.replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  if (base.endsWith("/api/v1")) return `${base}/${normalizedPath}`;
  if (base.endsWith("/api")) return `${base}/v1/${normalizedPath}`;
  return `${base}/api/v1/${normalizedPath}`;
}

/** Passes the visitor address to the API so rate limits apply per client. */
export function getClientIpHeaders(request: Request): Record<string, string> {
  // The last entry is the one appended by our own reverse proxy; earlier ones are client-controlled.
  const clientIp = request.headers.get("x-forwarded-for")?.split(",").pop()?.trim();
  return { ...(clientIp ? { "X-Forwarded-For": clientIp } : {}), ...clientContextFrom(request.headers) };
}

type HeaderReader = { get(name: string): string | null };

/** Device and approximate location of the visitor (the hosting platform's geo headers), passed on for the audit log. */
function clientContextFrom(source: HeaderReader): Record<string, string> {
  const out: Record<string, string> = {};
  const agent = source.get("user-agent");
  if (agent) out["X-Client-User-Agent"] = agent.slice(0, 300);
  const geo: Array<[string, string]> = [
    ["x-vercel-ip-country", "X-Client-Country"],
    ["x-vercel-ip-country-region", "X-Client-Region"],
    ["x-vercel-ip-city", "X-Client-City"],
    ["x-vercel-ip-latitude", "X-Client-Lat"],
    ["x-vercel-ip-longitude", "X-Client-Lng"]
  ];
  for (const [from, to] of geo) {
    const value = source.get(from);
    if (value) out[to] = value.slice(0, 120);
  }
  return out;
}

async function currentClientHeaders(): Promise<Record<string, string>> {
  try {
    const incoming = await headers();
    const clientIp = incoming.get("x-forwarded-for")?.split(",").pop()?.trim();
    return { ...(clientIp ? { "X-Forwarded-For": clientIp } : {}), ...clientContextFrom(incoming) };
  } catch {
    return {};
  }
}

export async function getAdminSession(): Promise<AdminSessionUser | null> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  const endpoint = getApiV1Url("auth/me");
  if (!token || !endpoint) return null;

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store"
    });
    if (!response.ok) return null;

    const payload = await response.json() as { data?: AdminSessionUser };
    return payload.data ?? null;
  } catch {
    return null;
  }
}

export async function forwardAdminApi(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: unknown
): Promise<Response> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  const endpoint = getApiV1Url(path);

  if (!token) {
    return Response.json({ message: "Authentication required." }, { status: 401 });
  }
  if (!endpoint) {
    return Response.json({ message: "API service is not configured." }, { status: 503 });
  }

  try {
    const response = await fetch(endpoint, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(await currentClientHeaders()),
        ...(body === undefined ? {} : { "Content-Type": "application/json" })
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      cache: "no-store"
    });
    const responseBody = await response.text();
    return new Response(responseBody, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" }
    });
  } catch {
    return Response.json({ message: "The API service could not be reached." }, { status: 502 });
  }
}

export async function forwardAdminUpload(path: string, formData: FormData): Promise<Response> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  const endpoint = getApiV1Url(path);

  if (!token) return Response.json({ message: "Authentication required." }, { status: 401 });
  if (!endpoint) return Response.json({ message: "API service is not configured." }, { status: 503 });

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` , ...(await currentClientHeaders()) },
      body: formData,
      cache: "no-store"
    });
    const responseBody = await response.text();
    return new Response(responseBody, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" }
    });
  } catch {
    return Response.json({ message: "The API service could not be reached." }, { status: 502 });
  }
}
