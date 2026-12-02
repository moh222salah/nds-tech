import { forwardAdminApi } from "@/lib/admin-session";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!/^[0-9]+$/.test(id)) return Response.json({ message: "Invalid user ID." }, { status: 400 });
  return forwardAdminApi(`admin/users/${id}/access`);
}

export async function PUT(request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!/^[0-9]+$/.test(id)) return Response.json({ message: "Invalid user ID." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ message: "Invalid request body." }, { status: 400 }); }
  return forwardAdminApi(`admin/users/${id}/access`, "PUT", body);
}
