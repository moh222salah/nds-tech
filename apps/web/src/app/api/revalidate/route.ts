import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-session";

/**
 * Called by the dashboard after a publish, so a change appears at once instead of waiting for the
 * one-minute regeneration window. Only a signed-in administrator can trigger it.
 */
export async function POST() {
  const store = await cookies();
  if (!store.get(ADMIN_SESSION_COOKIE)) {
    return NextResponse.json({ message: "Not signed in." }, { status: 401 });
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true });
}
