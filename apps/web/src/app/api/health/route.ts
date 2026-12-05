/** Lightweight process liveness endpoint; it intentionally does not query the CMS/API. */
export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } }
  );
}
