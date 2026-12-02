import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

const allowedActions = new Set(["setup", "confirm", "disable", "recovery"]);

type RouteContext = { params: Promise<{ action: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { action } = await context.params;
  if (!allowedActions.has(action)) {
    return Response.json({ message: "Unsupported verification action." }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }
  return forwardAdminApi(`auth/mfa/${action}`, "POST", body);
}
