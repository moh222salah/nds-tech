import { NextRequest } from "next/server";
import { forwardAdminApi } from "@/lib/admin-session";

const ACTIONS = new Set(["extend", "suspend", "reactivate", "mark-paid"]);

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if (!/^\d+$/.test(id) || !ACTIONS.has(action)) return Response.json({ message: "Not found." }, { status: 404 });

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  return forwardAdminApi(`admin/trials/${id}/${action}`, "POST", body);
}
