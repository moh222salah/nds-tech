import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { forwardAdminApi } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ source: string; id: string }> };

export async function PUT(request: NextRequest, context: RouteContext) {
  const { source, id } = await context.params;
  if (!["page", "content"].includes(source) || !/^[0-9]+$/.test(id)) {
    return Response.json({ message: "Invalid SEO item." }, { status: 400 });
  }
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: "Invalid request body." }, { status: 400 }); }

  const response = await forwardAdminApi("admin/seo/items/" + source + "/" + id, "PUT", body);
  // Saved: drop the cached public pages so visitors see the new title and description right away.
  if (response.ok) revalidatePath("/", "layout");
  return response;
}
