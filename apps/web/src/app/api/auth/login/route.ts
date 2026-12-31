import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, getApiV1Url, getClientIpHeaders } from "@/lib/admin-session";

/** The production host terminates TLS and reports it in x-forwarded-proto; a plain-HTTP host does not. */
function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";

  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const endpoint = getApiV1Url("auth/login");
  if (!endpoint) {
    return NextResponse.json({ message: "API service is not configured." }, { status: 503 });
  }

  let credentials: { email?: string; password?: string; otp?: string };
  try {
    credentials = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  if (
    typeof credentials.email !== "string" ||
    typeof credentials.password !== "string" ||
    !credentials.email.trim() ||
    !credentials.password
  ) {
    return NextResponse.json({ message: "أدخل البريد الإلكتروني وكلمة المرور." }, { status: 422 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...getClientIpHeaders(request) },
      body: JSON.stringify({ ...credentials, device_name: "nds-admin-web" }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
    const payload = await response.json().catch(() => null);
    if (!payload) {
      return NextResponse.json({ message: "خدمة تسجيل الدخول أرجعت ردًا غير مفهوم." }, { status: 502 });
    }

    if (response.status === 422 && payload.mfa_required) {
      return NextResponse.json(
        {
          mfaRequired: true,
          message: payload.errors?.otp ? "رمز التحقق غير صحيح." : "أدخل رمز التحقق من تطبيق المصادقة."
        },
        { status: 401 }
      );
    }

    if (!response.ok || typeof payload.access_token !== "string") {
      // A refused login keeps the API's own status and wording, so a throttle reads as a throttle
      // instead of a generic failure the administrator cannot act on.
      const upstream = typeof payload.message === "string" ? payload.message.trim() : "";
      return NextResponse.json(
        { message: response.status === 422 ? "بيانات الدخول غير صحيحة." : upstream || "تعذر تسجيل الدخول حاليًا." },
        { status: response.status === 422 ? 401 : response.status }
      );
    }

    const result = NextResponse.json({ user: payload.user });
    result.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: payload.access_token,
      httpOnly: true,
      // Secure only when the request itself arrived over HTTPS (the production host terminates TLS);
      // a plain-HTTP deployment such as staging or CI would otherwise set a cookie the browser drops.
      secure: isHttps(request),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60
    });
    return result;
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    const cause = error instanceof Error ? (error as { cause?: { code?: string } }).cause : undefined;
    const code = cause?.code ?? (error instanceof Error ? error.name : "unknown");
    console.error("auth/login upstream failure:", error instanceof Error ? `${error.name}: ${error.message}` : "unknown");
    return NextResponse.json(
      { code, message: timedOut ? "انتهت مهلة الاتصال بخدمة تسجيل الدخول." : "تعذر الاتصال بخدمة تسجيل الدخول." },
      { status: timedOut ? 504 : 502 }
    );
  }
}
