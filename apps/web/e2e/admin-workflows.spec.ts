import { expect, test } from "@playwright/test";
import { createPage, readPage, uniqueSlug } from "./admin-fixtures";

test.describe.configure({ retries: 0, timeout: 45_000 });
test.use({ storageState: "e2e/.auth/admin.json" });

test.beforeEach(async ({ page }) => {
  await page.goto("/admin");
  await expect(page.locator("h1")).toContainText("نظرة عامة");
});

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

test("the pages section edits the public site content and saves it live", async ({ page }) => {
  await page.getByRole("button", { name: /الصفحات والمحتوى/ }).first().click();
  await expect(page.getByRole("heading", { name: "محتوى الموقع العام" })).toBeVisible();

  await page.locator(".sc-nav .sc-card.live").first().click();
  const marker = uniqueSlug("site-content");
  await page.locator(".sc-field input").first().fill(marker);
  await page.getByRole("button", { name: /حفظ وتطبيق على الموقع/ }).click();
  await expect(page.getByText(/تم الحفظ/)).toBeVisible();

  const saved = await page.request.get("/api/admin/settings?market=sa&locale=ar");
  expect(saved.status()).toBe(200);
  expect(JSON.stringify((await saved.json()).data.settings)).toContain(marker);
});

test("the content editor creates a bilingual service draft", async ({ page }) => {
  const slug = uniqueSlug("e2e-service");

  await page.getByText("الخدمات والحلول", { exact: true }).click();
  await page.getByRole("button", { name: /إضافة سجل/ }).click();
  await page.getByPlaceholder("content-slug").fill(slug);
  const translations = page.locator(".content-translation-grid");
  await translations.locator('[dir="rtl"] input').fill("خدمة اختبار");
  await translations.locator('[dir="rtl"] textarea').nth(0).fill("وصف الخدمة بالعربية");
  await translations.locator('[dir="rtl"] textarea').nth(1).fill("تفاصيل الخدمة بالعربية");
  await translations.locator('[dir="ltr"] input').fill("Test service");
  await translations.locator('[dir="ltr"] textarea').nth(0).fill("Service description in English");
  await translations.locator('[dir="ltr"] textarea').nth(1).fill("Detailed service content");
  await page.getByRole("button", { name: "حفظ المسودة", exact: true }).click();
  await expect(page.getByText("تم حفظ المسودة وتسجيل إصدار جديد.")).toBeVisible();

  const list = await page.request.get(`/api/admin/content?kind=service&q=${slug}`);
  expect(list.status()).toBe(200);
  const saved = (await list.json()).data.find((row: any) => row.slug === slug);
  expect(saved).toBeTruthy();
  expect(saved.status).toBe("draft");

  const detail = await page.request.get(`/api/admin/content/${saved.id}`);
  const entry = (await detail.json()).data;
  const ar = entry.translations.find((t: any) => t.locale === "ar");
  const en = entry.translations.find((t: any) => t.locale === "en");
  expect(ar.title).toBe("خدمة اختبار");
  expect(ar.body.content).toBe("تفاصيل الخدمة بالعربية");
  expect(en.title).toBe("Test service");
  expect(en.body.content).toBe("Detailed service content");
});

test("the media library stores a real upload with its bilingual alternative text", async ({ page }) => {
  const name = `${uniqueSlug("nds-test")}.png`;

  await page.getByText("مكتبة الوسائط", { exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({ name, mimeType: "image/png", buffer: png });
  await page.getByPlaceholder("وصف الصورة لقارئات الشاشة").fill("صورة اختبار");
  await page.getByPlaceholder("Describe the image").fill("Test image");
  await page.getByRole("button", { name: "رفع الملف", exact: true }).click();
  await expect(page.getByText("تم رفع الملف وحفظ بياناته بنجاح.")).toBeVisible();

  const list = await page.request.get("/api/admin/media");
  expect(list.status()).toBe(200);
  const body = await list.json();
  const asset = body.data.find((row: any) => row.original_name === name);
  expect(asset, `uploaded asset ${name} should be listed`).toBeTruthy();
  const alt = (locale: string) => asset.translations.find((t: any) => t.locale === locale)?.alt_text;
  expect(alt("ar")).toBe("صورة اختبار");
  expect(alt("en")).toBe("Test image");
});

test("the redirect manager stores a permanent redirect", async ({ page }) => {
  const marker = uniqueSlug("legacy");
  const source = `/sa/ar/${marker}`;

  await page.getByText(/SEO/).first().click();
  await page.getByLabel("المسار القديم").fill(source);
  await page.getByLabel("الوجهة الجديدة").fill("/sa/ar/current-page");
  await page.getByRole("button", { name: "حفظ قاعدة التحويل", exact: true }).click();
  await expect(page.getByText(/تم حفظ قاعدة التحويل/)).toBeVisible();

  const list = await page.request.get("/api/admin/redirects");
  expect(list.status()).toBe(200);
  const rule = (await list.json()).data.find((row: any) => row.source_path === source);
  expect(rule).toBeTruthy();
  expect(rule.destination).toBe("/sa/ar/current-page");
  expect(rule.status_code).toBe(301);
});

test("market settings persist the selected market and locale", async ({ page }) => {
  await page.getByText("الأسواق واللغات", { exact: true }).click();
  const egyptianArabic = page.waitForResponse((response) =>
    response.url().includes("/api/admin/settings?market=eg&locale=ar") && response.request().method() === "GET"
  );
  await page.getByLabel("السوق").selectOption("eg");
  await egyptianArabic;
  const egyptianEnglish = page.waitForResponse((response) =>
    response.url().includes("/api/admin/settings?market=eg&locale=en") && response.request().method() === "GET"
  );
  await page.getByLabel("لغة المحتوى").selectOption("en");
  await egyptianEnglish;
  await page.getByLabel("اسم العلامة التجارية").fill("NDS Technology Egypt");
  await page.getByLabel("البريد الإلكتروني").fill("hello@example.test");
  await page.getByRole("button", { name: "حفظ إعدادات السوق", exact: true }).click();
  await expect(page.getByText("تم حفظ إعدادات السوق واللغة بنجاح.")).toBeVisible();

  const response = await page.request.get("/api/admin/settings?market=eg&locale=en");
  expect(response.status()).toBe(200);
  const settings = (await response.json()).data.settings;
  expect(settings.brand_name).toBe("NDS Technology Egypt");
  expect(settings.contact_email).toBe("hello@example.test");
});

test("the activity log shows the audit entries the server recorded", async ({ page }) => {
  const marker = uniqueSlug("audited");
  const before = await (await page.request.get("/api/admin/activity")).json();
  const created = await page.request.post("/api/admin/redirects", {
    data: { source_path: `/sa/ar/${marker}`, destination: "/sa/ar/current-page", status_code: 301 }
  });
  expect(created.status()).toBe(201);

  const after = await (await page.request.get("/api/admin/activity")).json();
  expect(after.total).toBe(before.total + 1);
  expect(after.data[0].action).toContain("redirect");

  await page.getByText("سجل النشاط", { exact: true }).click();
  await expect(page.locator(".act-panel").first()).toBeVisible();
});

test("publishing submits, approves and publishes a real page", async ({ page }) => {
  const slug = uniqueSlug("workflow-page");
  const created = await createPage(page, {
    slug,
    translations: {
      ar: { title: `صفحة دورة النشر ${slug}`, summary: "ملخص صفحة دورة النشر" },
      en: { title: `Publishing workflow page ${slug}`, summary: "Publishing workflow page summary" }
    }
  });

  await page.getByText("النشر والإصدارات", { exact: true }).click();
  await page.getByRole("button", { name: new RegExp(slug) }).click();

  await page.getByRole("button", { name: "إرسال للمراجعة" }).click();
  await expect(page.getByText("تم تنفيذ الإجراء بنجاح.")).toBeVisible();
  expect((await readPage(page, created.id)).status).toBe("in_review");

  await page.getByRole("button", { name: "اعتماد المحتوى" }).click();
  await expect(page.getByRole("button", { name: "نشر الآن" })).toBeVisible();
  expect((await readPage(page, created.id)).status).toBe("approved");

  await page.getByRole("button", { name: "نشر الآن" }).click();
  await expect(page.locator(".publishing-detail-head")).toContainText(/منشور|published/);
  expect((await readPage(page, created.id)).status).toBe("published");
});

test("publishing schedules an approved page with the chosen time", async ({ page }) => {
  const slug = uniqueSlug("scheduled-page");
  const created = await createPage(page, {
    slug,
    market_scope: ["sa"],
    translations: {
      ar: { title: `صفحة مجدولة ${slug}`, summary: "ملخص الصفحة المجدولة" },
      en: { title: `Scheduled page ${slug}`, summary: "Scheduled page summary" }
    }
  });
  for (const action of ["submit-review", "approve"]) {
    const response = await page.request.post(`/api/admin/pages/${created.id}/${action}`);
    expect(response.status()).toBe(200);
  }

  await page.getByText("النشر والإصدارات", { exact: true }).click();
  await page.getByRole("button", { name: new RegExp(slug) }).click();
  await page.locator('input[type="datetime-local"]').fill("2027-03-01T10:30");
  await page.getByRole("button", { name: "جدولة", exact: true }).click();
  await expect(page.locator(".publishing-detail-head")).toContainText(/مجدول|scheduled/);

  const saved = await readPage(page, created.id);
  expect(saved.status).toBe("scheduled");
  expect(String(saved.published_at)).toMatch(/2027-03-01T/);
});

test("the publishing workspace shows a page's revision snapshot", async ({ page }) => {
  const slug = uniqueSlug("revision-page");
  const created = await createPage(page, {
    slug,
    translations: {
      ar: { title: `صفحة منشورة ${slug}`, summary: "ملخص الصفحة" },
      en: { title: `Published test page ${slug}`, summary: "Published page summary" }
    }
  });

  const revisions = await page.request.get(`/api/admin/pages/${created.id}/revisions`);
  expect(revisions.status()).toBe(200);
  expect((await revisions.json()).data.length).toBeGreaterThan(0);

  await page.getByText("النشر والإصدارات", { exact: true }).click();
  await page.getByRole("button", { name: new RegExp(slug) }).click();
  await expect(page.getByText("الإصدار 1")).toBeVisible();
  await page.getByText("عرض بيانات النسخة").click();
  await expect(page.locator(".publishing-revisions pre")).toContainText(slug);
});

test("restoring a published revision creates a fresh draft", async ({ page }) => {
  const slug = uniqueSlug("restore-page");
  const created = await createPage(page, {
    slug,
    translations: {
      ar: { title: "صفحة أولى", summary: "ملخص أول" },
      en: { title: "First version", summary: "First summary" }
    }
  });

  for (const action of ["submit-review", "approve", "publish"]) {
    const response = await page.request.post(`/api/admin/pages/${created.id}/${action}`);
    expect(response.status(), `${action}: ${await response.text()}`).toBe(200);
  }

  const revisions = await page.request.get(`/api/admin/pages/${created.id}/revisions`);
  const published = (await revisions.json()).data.find((row: any) => row.status === "published");
  expect(published).toBeTruthy();

  const restore = await page.request.post(`/api/admin/pages/${created.id}/revisions/${published.id}/restore`);
  expect(restore.status(), await restore.text()).toBe(201);
  const restored = (await restore.json()).data;
  expect(restored.status).toBe("draft");
  expect(restored.publish_slug).toBe(slug);

  const invalid = await page.request.post(`/api/admin/pages/not-a-number/revisions/${published.id}/restore`);
  expect(invalid.status()).toBe(400);
});
