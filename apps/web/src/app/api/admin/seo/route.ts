import { forwardAdminApi } from "@/lib/admin-session";

export async function GET() {
  return forwardAdminApi("admin/seo/overview");
}
