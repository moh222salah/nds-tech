import { getApiV1Url, getClientIpHeaders } from "@/lib/admin-session";

/** Asks the API for the hosted payment page of the trial that owns the emailed payment token. */
export async function POST(request: Request) {
  const endpoint = getApiV1Url("public/trials/checkout");
  if (!endpoint) return Response.json({ message: "Payment service is not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...getClientIpHeaders(request) },
      body: JSON.stringify(body),
      cache: "no-store"
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" }
    });
  } catch {
    return Response.json({ message: "Payment service could not be reached." }, { status: 502 });
  }
}
