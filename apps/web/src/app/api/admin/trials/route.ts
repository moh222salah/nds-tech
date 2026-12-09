import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();
  return forwardAdminApi(`admin/trials${query ? `?${query}` : ""}`);
}
