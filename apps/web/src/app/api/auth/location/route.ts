import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }
  return forwardAdminApi("auth/location", "POST", body);
}
