import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { forwardAdminApi } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

/** Saves the site settings of one market and language (public site sections live inside them), then refreshes the public pages. */
export async function PUT(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: "Invalid request body." }, { status: 400 }); }

  const input = body as { market?: unknown; locale?: unknown; settings?: unknown } | null;
  if (!input || !["sa", "eg"].includes(String(input.market)) || !["ar", "en"].includes(String(input.locale))
    || !input.settings || typeof input.settings !== "object" || Array.isArray(input.settings)) {
    return Response.json({ message: "Invalid site content request." }, { status: 422 });
  }

  const response = await forwardAdminApi("admin/settings", "PUT", { market: input.market, locale: input.locale, settings: input.settings });
  if (response.ok) revalidatePath("/", "layout");
  return response;
}
