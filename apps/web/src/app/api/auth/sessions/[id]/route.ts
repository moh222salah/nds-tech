import { forwardAdminApi } from "@/lib/admin-session";

type RouteContext = { params: Promise<{ id: string }> };

/** DELETE /api/auth/sessions/<id> ends one session; /api/auth/sessions/others ends every session except the current one. */
export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (id === "others") return forwardAdminApi("auth/sessions", "DELETE");
  if (!/^\d+$/.test(id)) return Response.json({ message: "Invalid session." }, { status: 400 });
  return forwardAdminApi(`auth/sessions/${id}`, "DELETE");
}
