import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { ADMIN_SESSION_COOKIE, getAdminSession, getApiV1Url, getClientIpHeaders } from "@/lib/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_LOGO = 4 * 1024 * 1024; // Vercel functions accept request bodies up to ~4.5 MB
const MAX_ICON = 2 * 1024 * 1024;

async function forward(request: NextRequest, method: "POST" | "DELETE", body?: FormData) {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  const endpoint = getApiV1Url("admin/brand");
  if (!token || !endpoint) return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  try {
    const upstream = await fetch(endpoint, {
      method,
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...getClientIpHeaders(request) },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(25000)
    });
    const payload = await upstream.json().catch(() => ({}));
    if (upstream.ok) {
      revalidateTag("brand");
      revalidatePath("/", "layout");
    }
    return NextResponse.json(payload, { status: upstream.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "Brand service unreachable." }, { status: 502 });
  }
}

async function allowed() {
  const user = await getAdminSession();
  if (!user) return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  if (!user.permissions.includes("settings.manage")) return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  return null;
}

export async function POST(request: NextRequest) {
  const denied = await allowed();
  if (denied) return denied;
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ message: "Invalid form." }, { status: 400 }); }
  const logo = form.get("logo");
  const icon = form.get("icon");
  if (!(logo instanceof File)) return NextResponse.json({ message: "Logo file required." }, { status: 422 });
  if (logo.size > MAX_LOGO) return NextResponse.json({ message: "Logo is larger than 4 MB." }, { status: 413 });
  const upstream = new FormData();
  upstream.append("logo", logo, logo.name);
  if (icon instanceof File && icon.size > 0) {
    if (icon.size > MAX_ICON) return NextResponse.json({ message: "Icon is larger than 2 MB." }, { status: 413 });
    upstream.append("icon", icon, icon.name);
  }
  return forward(request, "POST", upstream);
}

export async function DELETE(request: NextRequest) {
  const denied = await allowed();
  if (denied) return denied;
  return forward(request, "DELETE");
}
