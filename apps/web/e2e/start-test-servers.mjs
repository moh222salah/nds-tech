import { spawn } from "node:child_process";
import { createServer } from "node:http";

const superAdminPermissions = [
  "pages.view", "pages.create", "pages.update", "pages.submit_review", "pages.approve", "pages.publish", "pages.archive",
  "content.view", "content.create", "content.update", "content.submit_review", "content.approve", "content.publish", "content.archive",
  "media.view", "media.upload", "media.delete", "leads.view", "leads.manage",
  "users.view", "users.create", "users.update", "users.assign_roles",
  "seo.view", "seo.manage", "settings.view", "settings.manage", "activity.view"
];

function json(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

const mockApi = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:8999");
  const token = (request.headers.authorization ?? "").replace(/^Bearer\\s+/i, "");

  if (url.pathname === "/api/v1/public/site" && request.method === "GET") {
    const market = url.searchParams.get("market");
    const locale = url.searchParams.get("locale");
    if (!["sa", "eg"].includes(market) || !["ar", "en"].includes(locale)) {
      return json(response, 422, { message: "Unsupported market or locale." });
    }
    const marketName = market === "sa" ? "Saudi Arabia" : "Egypt";
    const localizedTitle = locale === "ar"
      ? (market === "sa" ? "حلولنا في السعودية" : "حلولنا في مصر")
      : (market === "sa" ? "Our solutions in Saudi Arabia" : "Our solutions in Egypt");
    return json(response, 200, {
      data: {
        brand_name: market === "sa" ? "NDS Saudi" : "NDS Egypt",
        tagline: marketName,
        navigation: [],
        hero: {
          title: localizedTitle,
          summary: locale === "ar" ? "محتوى عربي خاص بالسوق المحدد." : "English content for the selected market.",
          seo_title: localizedTitle,
          seo_description: locale === "ar" ? "وصف عربي." : "English description."
        },
        site_settings: {},
        footer_text: locale === "ar" ? "© إن دي إس" : "© NDS"
      },
      meta: { market, locale }
    });
  }

  if (url.pathname.startsWith("/api/v1/public/pages/") && request.method === "GET") {
    const slug = decodeURIComponent(url.pathname.split("/").pop() ?? "");
    if (slug !== "about-us") return json(response, 404, { message: "Page not found." });
    return json(response, 200, {
      data: {
        id: 91,
        slug,
        type: "page",
        brand_name: "NDS Technology",
        navigation: [{ label: "الرئيسية", href: "/sa/ar" }],
        title: "من نحن — صفحة اختبار",
        summary: "صفحة CMS منشورة ومربوطة بالسوق واللغة.",
        body: { content: "محتوى الصفحة المخصص من نظام إدارة المحتوى." },
        seo_title: "من نحن | NDS Technology",
        seo_description: "تعرف على NDS Technology.",
        footer_text: "© NDS Technology"
      }
    });
  }

  if (url.pathname === "/api/v1/auth/login" && request.method === "POST") {
    let raw = "";
    request.on("data", (chunk) => { raw += chunk; });
    request.on("end", () => {
      const { otp } = JSON.parse(raw || "{}");
      if (otp === "123456") return json(response, 200, { access_token: "e2e-super-admin-token", user: { id: 1 } });
      return json(response, 422, { mfa_required: true, message: "Code required.", ...(otp ? { errors: { otp: ["Invalid."] } } : {}) });
    });
    return;
  }

  if (url.pathname === "/api/v1/auth/mfa/setup" && request.method === "POST") {
    return json(response, 200, { data: { secret: "E2ESECRET", otpauth_url: "otpauth://totp/NDS:admin?secret=E2ESECRET" } });
  }

  if (url.pathname === "/api/v1/auth/mfa/confirm" && request.method === "POST") {
    return json(response, 200, { data: { recovery_codes: ["aaaaaaaaaa-bbbbbbbbbb"] } });
  }

  if (url.pathname === "/api/v1/auth/me" && request.method === "GET") {
    if (!token.startsWith("e2e-")) return json(response, 401, { message: "Unauthenticated." });
    const isSuperAdmin = token === "e2e-super-admin-token";
    const isUserOnly = token === "e2e-user-only-token";
    const permissions = isSuperAdmin
      ? superAdminPermissions
      : isUserOnly
        ? ["users.view"]
        : ["pages.view", "pages.create", "pages.update", "pages.submit_review", "content.view"];
    return json(response, 200, {
      data: {
        id: isSuperAdmin ? 1 : isUserOnly ? 3 : 2,
        name: isSuperAdmin ? "E2E Super Admin" : isUserOnly ? "E2E User Viewer" : "E2E Content Manager",
        email: isSuperAdmin ? "admin@example.test" : isUserOnly ? "users@example.test" : "editor@example.test",
        roles: [isSuperAdmin ? "super-admin" : isUserOnly ? "user-viewer" : "content-manager"],
        permissions
      }
    });
  }

  if (request.method === "GET" && url.pathname.startsWith("/api/v1/admin/")) {
    if (!token.startsWith("e2e-")) return json(response, 401, { message: "Unauthenticated." });
    const isSuperAdmin = token === "e2e-super-admin-token";
    const isUserOnly = token === "e2e-user-only-token";
    const permissions = isSuperAdmin
      ? superAdminPermissions
      : isUserOnly
        ? ["users.view"]
        : ["pages.view", "pages.create", "pages.update", "pages.submit_review", "content.view"];
    const modulePermissions = [
      { path: "/api/v1/admin/pages", permission: "pages.view" },
      { path: "/api/v1/admin/content", permission: "content.view" },
      { path: "/api/v1/admin/users", permission: "users.view" }
    ];
    const required = modulePermissions.find((item) => url.pathname.startsWith(item.path))?.permission;
    if (required && !permissions.includes(required)) {
      return json(response, 403, { message: "Forbidden." });
    }
    if (required) {
      return json(response, 200, { data: [], current_page: 1, per_page: 50, total: 0, last_page: 1 });
    }
  }

  const pageRestoreMatch = url.pathname.match(/^\/api\/v1\/admin\/pages\/(\\d+)\/revisions\/(\\d+)\/restore$/);
  if (pageRestoreMatch && request.method === "POST") {
    if (!token.startsWith("e2e-")) return json(response, 401, { message: "Unauthenticated." });
    return json(response, 201, {
      data: {
        id: 62,
        slug: "restore-61-e2e",
        publish_slug: "e2e-published-page",
        status: "draft",
        translations: [{ locale: "ar", title: "نسخة مستعادة" }, { locale: "en", title: "Restored version" }]
      }
    });
  }

  const contentRestoreMatch = url.pathname.match(/^\/api\/v1\/admin\/content\/(\\d+)\/revisions\/(\\d+)\/restore$/);
  if (contentRestoreMatch && request.method === "POST") {
    if (!token.startsWith("e2e-")) return json(response, 401, { message: "Unauthenticated." });
    return json(response, 201, {
      data: {
        id: 72,
        slug: "restore-71-e2e",
        publish_slug: "e2e-published-service",
        status: "draft",
        translations: [{ locale: "ar", title: "خدمة مستعادة" }, { locale: "en", title: "Restored service" }]
      }
    });
  }

  if (url.pathname === "/api/v1/admin/dashboard/overview" && request.method === "GET") {
    if (!token.startsWith("e2e-")) return json(response, 401, { message: "Unauthenticated." });
    return json(response, 200, {
      data: {
        pages: { total: 0, draft: 0, in_review: 0, approved: 0, published: 0, scheduled: 0 },
        content: { total: 0, draft: 0, in_review: 0, approved: 0, published: 0, scheduled: 0 },
        leads: { total: 0, new: 0 },
        media: { total: 0 },
        users: { total: 1 },
        translation_completion: 0,
        pending_review: 0,
        scheduled: [],
        activity: []
      }
    });
  }

  if (url.pathname === "/api/v1/admin/pages" && request.method === "GET") {
    if (!token.startsWith("e2e-")) return json(response, 401, { message: "Unauthenticated." });
    if (token !== "e2e-super-admin-token" && token !== "e2e-content-manager-token") {
      return json(response, 403, { message: "Forbidden." });
    }
    return json(response, 200, { data: [], current_page: 1, per_page: 50, total: 0, last_page: 1 });
  }

  if (url.pathname === "/api/v1/public/services") {
    return json(response, 200, {
      data: [{ id: 1, slug: "erp", kind: "service", featured: false, title: "E2E ERP service", summary: "Service summary.", image: { id: 5, url: "/e2e-cover.png", alt: "E2E cover", width: 1200, height: 675 } }]
    });
  }

  if (url.pathname === "/api/v1/public/industries/e2e-factories") {
    return json(response, 200, {
      data: {
        id: 2, slug: "e2e-factories", kind: "industry", featured: false, title: "E2E factories", summary: "Industry summary.",
        body: { content: "Intro.", challenges: "Stock gaps\\n\\nLate reports", scenario: "Receive order\\nShip order", modules: "   " }
      }
    });
  }

  if (url.pathname === "/api/v1/public/sitemap") {
    return json(response, 200, { data: [{ path: "/sa/ar", last_modified: null }] });
  }

  if (url.pathname === "/api/v1/public/redirect") {
    if (["/old-company-page", "/?p=123"].includes(url.searchParams.get("path"))) {
      return json(response, 200, { data: { destination: "/sa/ar/about-us", status_code: 301 } });
    }
    return json(response, 404, { message: "No redirect." });
  }

  return json(response, 404, { message: "Mock endpoint not found." });
});

await new Promise((resolve, reject) => {
  mockApi.once("error", reject);
  mockApi.listen(8999, "127.0.0.1", resolve);
});

const next = spawn(process.execPath, [
  ".next/standalone/server.js"
], {
  stdio: "inherit",
  env: {
    ...process.env,
    HOSTNAME: "127.0.0.1",
    PORT: "3100",
    API_BASE_URL: "http://127.0.0.1:8999/api",
    NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:8999/api",
    NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3100"
  }
});

function shutdown() {
  next.kill("SIGTERM");
  mockApi.close();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

next.on("exit", (code) => {
  mockApi.close();
  process.exit(code ?? 1);
});
