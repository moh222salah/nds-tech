import { expect, type Page } from "@playwright/test";

/** A slug that cannot collide with another run or another test. */
export function uniqueSlug(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1_000_000).toString(36)}`;
}

export type Translations = Record<string, { title: string; summary?: string; body?: { content?: string } }>;

/** Creates a real page through the admin API the dashboard itself calls. */
export async function createPage(
  page: Page,
  overrides: { slug?: string; market_scope?: string[]; translations?: Translations } = {}
): Promise<{ id: number; slug: string }> {
  const slug = overrides.slug ?? uniqueSlug("e2e-page");
  const response = await page.request.post("/api/admin/pages", {
    data: {
      slug,
      type: "page",
      market_scope: overrides.market_scope ?? ["sa", "eg"],
      translations: overrides.translations ?? {
        ar: { title: `صفحة اختبار ${slug}`, summary: "ملخص الصفحة", body: { content: "محتوى الصفحة" } },
        en: { title: `Test page ${slug}`, summary: "Page summary", body: { content: "Page content" } }
      }
    }
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()).data;
}

/** Creates a real content entry (service by default) through the admin API. */
export async function createEntry(
  page: Page,
  overrides: { kind?: string; slug?: string; market_scope?: string[]; translations?: Translations } = {}
): Promise<{ id: number; slug: string }> {
  const slug = overrides.slug ?? uniqueSlug("e2e-entry");
  const response = await page.request.post("/api/admin/content", {
    data: {
      kind: overrides.kind ?? "service",
      slug,
      market_scope: overrides.market_scope ?? ["sa", "eg"],
      translations: overrides.translations ?? {
        ar: { title: `خدمة اختبار ${slug}`, summary: "وصف الخدمة", body: { content: "تفاصيل الخدمة" } },
        en: { title: `Test service ${slug}`, summary: "Service summary", body: { content: "Service details" } }
      }
    }
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()).data;
}

export async function readPage(page: Page, id: number): Promise<Record<string, any>> {
  const response = await page.request.get(`/api/admin/pages/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()).data;
}

export async function readEntry(page: Page, id: number): Promise<Record<string, any>> {
  const response = await page.request.get(`/api/admin/content/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()).data;
}
