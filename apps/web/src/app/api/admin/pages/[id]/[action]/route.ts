import { revalidatePath } from "next/cache";
import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

const allowedActions = new Set(["submit-review", "approve", "publish", "archive", "create-draft", "schedule", "return-to-draft", "unschedule", "unarchive"]);

/** Actions that change what the public site should show. Public pages are generated once and
 *  revalidated at most once a minute, so a publish has to say so explicitly, otherwise the change
 *  waits for the window and anything reading the site straight after a publish sees the old copy. */
const contentChangingActions = new Set(["publish", "archive", "unarchive", "schedule", "unschedule", "return-to-draft"]);

type RouteContext = { params: Promise<{ id: string; action: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { id, action } = await context.params;
  if (!/^\d+$/.test(id) || !allowedActions.has(action)) {
    return Response.json({ message: "Unsupported page workflow action." }, { status: 400 });
  }
  let response: Response;
  if (action === "schedule") {
    let body: unknown;
    try { body = await request.json(); }
    catch { return Response.json({ message: "Invalid schedule request." }, { status: 400 }); }
    response = await forwardAdminApi(`admin/pages/${id}/${action}`, "POST", body);
  } else {
    response = await forwardAdminApi(`admin/pages/${id}/${action}`, "POST");
  }
  if (response.ok && contentChangingActions.has(action)) {
    revalidatePath("/", "layout");
  }
  return response;
}
