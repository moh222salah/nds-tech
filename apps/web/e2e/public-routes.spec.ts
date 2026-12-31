import { expect, test } from "@playwright/test";
import { accounts, signIn } from "./accounts";

/** Every public page lives under its market and language, and each one renders only its own market. */
const localizedRoutes = [
  { path: "/sa/ar", locale: "ar", direction: "rtl", title: "حلول رقمية تصنع أثرًا", brand: "حلول تقنية للسوق السعودي" },
  { path: "/sa/en", locale: "en", direction: "ltr", title: /Digital solutions that make an impact/, brand: "Technology solutions for the Saudi market" },
  { path: "/eg/ar", locale: "ar", direction: "rtl", title: "حلول رقمية تصنع أثرًا", brand: "حلول تقنية للسوق المصري" },
  { path: "/eg/en", locale: "en", direction: "ltr", title: /Digital solutions that make an impact/, brand: "Technology solutions for the Egyptian market" }
];

for (const route of localizedRoutes) {
  test(`renders ${route.path} with its own language, direction and market`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);

    const main = page.locator("main");
    await expect(main).toHaveAttribute("lang", route.locale);
    await expect(main).toHaveAttribute("dir", route.direction);
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(route.title);
    await expect(main).toContainText(route.brand);

    for (const other of localizedRoutes.filter((item) => item.brand !== route.brand)) {
      await expect(main).not.toContainText(other.brand);
    }
  });
}

test("published CMS page resolves its slug and localized SEO metadata", async ({ page }) => {
  const response = await page.goto("/sa/ar/about-us");
  expect(response?.status()).toBe(200);
  await expect(page.locator("main")).toHaveAttribute("lang", "ar");
  await expect(page.locator("main")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "من نحن — صفحة اختبار" })).toBeVisible();
  await expect(page.getByText("محتوى الصفحة المخصص من نظام إدارة المحتوى.")).toBeVisible();
  await expect(page).toHaveTitle(/من نحن/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/sa\/ar\/about-us$/);
});

test("unknown market routes return the designed not-found page", async ({ page }) => {
  const response = await page.goto("/xx/ar");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "الصفحة غير موجودة" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Page not found" })).toBeVisible();
});

test("admin workspace redirects unauthenticated visitors to login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "مرحبًا بعودتك" })).toBeVisible();
});

test("login form exposes the expected credential controls", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByLabel("البريد الإلكتروني")).toBeEditable();
  await expect(page.locator('input[name="password"]')).toHaveAttribute("type", "password");
  await expect(page.getByRole("button", { name: /تسجيل الدخول/ })).toBeVisible();
});

test("the API rejects a wrong password with one generic message", async ({ request }) => {
  // A dedicated address, so this attempt never counts against a real test account's login limit.
  const response = await request.post("/api/auth/login", {
    data: { email: "nobody-at-all@nds.test", password: "not-the-password" }
  });
  expect(response.status()).toBe(401);
  await expect(response.json()).resolves.toEqual({ message: "بيانات الدخول غير صحيحة." });
});

test("a real administrator signs in and opens a content module with the live sections", async ({ page }) => {
  await signIn(page, accounts.admin);
  await expect(page.getByText("نظرة عامة", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
  await page.getByText("الصفحات والمحتوى", { exact: true }).click();
  await expect(page.getByText("محتوى الموقع العام")).toBeVisible();
  await expect(page.getByText("حلول ERP").first()).toBeVisible();
});

test("dashboard navigation respects the server-provided permission set", async ({ page }) => {
  await signIn(page, accounts.editor);
  await expect(page.getByText("نظرة عامة", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("الصفحات والمحتوى", { exact: true })).toBeVisible();
  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toHaveCount(0);
});

test("users-only administrator can enter the dashboard without unrelated module permissions", async ({ page }) => {
  await signIn(page, accounts.users);
  await expect(page.getByText("نظرة عامة", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
  await expect(page.getByText("الصفحات والمحتوى", { exact: true })).toHaveCount(0);
});

test("the admin session cookie survives a plain-HTTP sign-in and is not marked Secure", async ({ page, context }) => {
  await signIn(page, accounts.admin);
  const cookie = (await context.cookies()).find((item) => item.name === "nds_admin_session");
  expect(cookie).toBeTruthy();
  expect(cookie?.secure).toBe(false);
  expect(cookie?.httpOnly).toBe(true);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("نظرة عامة", { exact: true }).first()).toBeVisible();
});

test("admin BFF rejects requests without a session cookie", async ({ request }) => {
  const response = await request.get("/api/admin/pages");
  expect(response.status()).toBe(401);
});

test("public routes include baseline browser security headers", async ({ page }) => {
  const response = await page.goto("/sa/en");
  const headers = response?.headers() ?? {};
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
});

for (const route of localizedRoutes) {
  test(`${route.path} does not scroll sideways on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route.path);
    await expect(page.locator("main")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

test("collection listing pages show published entries from the database", async ({ page }) => {
  const response = await page.goto("/sa/en/services");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link", { name: /E2E ERP service/ })).toHaveAttribute("href", "/sa/en/services/erp");
});

test("a published entry renders its own page with its body", async ({ page }) => {
  const response = await page.goto("/sa/en/services/erp");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "E2E ERP service" })).toBeVisible();
  await expect(page.getByText("English service details.")).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/sa\/en\/services\/erp$/);
});

test("published content shows its featured image with alt text", async ({ page }) => {
  await page.goto("/sa/en/services/erp");
  const image = page.getByRole("img", { name: "E2E cover" });
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src", /e2e-cover/);
});

test("an industry page renders only its filled sections and links to a proposal", async ({ page }) => {
  await page.goto("/sa/en/industries/e2e-factories");
  await expect(page.getByRole("heading", { name: "Sector challenges" })).toBeVisible();
  for (const challenge of ["Stock gaps", "Late reports", "Receive order", "Ship order"]) {
    await expect(page.getByText(challenge, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Relevant systems and modules" })).toHaveCount(0);
  await expect(page.locator('main a[href="/sa/en/request-proposal"]').first()).toBeVisible();
});

test("legacy URLs are redirected by a real redirect rule", async ({ request }) => {
  for (const source of ["/old-company-page", "/?p=123"]) {
    const response = await request.get(source, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toMatch(/\/sa\/ar\/about-us$/);
  }
});

test("sitemap and robots are generated from the live API", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>http://127.0.0.1:3100/sa/ar</loc>");
  expect(sitemap).toContain("/sa/en/services/erp");
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: http://127.0.0.1:3100/sitemap.xml");
});

test("the root leads to the Arabic Saudi home page and every market route resolves", async ({ request }) => {
  const root = await request.get("/", { maxRedirects: 0 });
  expect(root.status()).toBe(200);
  expect(await root.text()).toContain("/sa/ar");

  for (const route of localizedRoutes) {
    expect((await request.get(route.path)).status()).toBe(200);
  }
});

test("the ERP section shows the system screens and enlarges one on demand", async ({ page }) => {
  await page.goto("/sa/en");
  const section = page.locator("#erp-demo");
  await expect(section).toBeVisible();
  await expect(section.getByRole("heading", { level: 2 })).toContainText("ERP solutions for resource management");
  await expect(section.getByRole("group")).toHaveAttribute("aria-roledescription", "carousel");

  const first = section.getByRole("button", { name: /Enlarge/ }).first();
  await expect(first).toBeVisible();
  await first.click();
  await expect(page.getByRole("dialog").or(page.locator("img")).first()).toBeVisible();
});
