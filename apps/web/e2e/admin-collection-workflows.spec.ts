import { expect, test } from "@playwright/test";
import { createEntry, readEntry, uniqueSlug } from "./admin-fixtures";

test.describe.configure({ retries: 0 });

test.describe("publishing", () => {
  test.use({ storageState: "e2e/.auth/admin.json" });

  test("a service moves through review, approval and publication on real records", async ({ page }) => {
    const slug = uniqueSlug("e2e-publishing-service");
    const title = `خدمة دورة النشر ${slug}`;
    const entry = await createEntry(page, {
      kind: "service",
      slug,
      translations: {
        ar: { title, summary: "وصف الخدمة", body: { content: "تفاصيل الخدمة" } },
        en: { title: `Publishing workflow service ${slug}`, summary: "Service summary", body: { content: "Service details" } }
      }
    });
    expect((await readEntry(page, entry.id)).status).toBe("draft");

    await page.goto("/admin");
    await page.getByText("الخدمات والحلول", { exact: true }).click();
    await page.getByRole("button", { name: new RegExp(title) }).click();

    await page.getByRole("button", { name: "إرسال للمراجعة" }).click();
    await expect(page.getByText("تم إرسال المحتوى للمراجعة.")).toBeVisible();
    expect((await readEntry(page, entry.id)).status).toBe("in_review");

    await page.getByRole("button", { name: "اعتماد", exact: true }).click();
    await expect(page.getByText("تم اعتماد المحتوى.")).toBeVisible();
    expect((await readEntry(page, entry.id)).status).toBe("approved");

    await page.getByRole("button", { name: "نشر الآن" }).click();
    await expect(page.getByText("تم نشر المحتوى.")).toBeVisible();
    expect((await readEntry(page, entry.id)).status).toBe("published");
  });
});

test.describe("a restricted account", () => {
  test.use({ storageState: "e2e/.auth/users.json" });

  test("only sees the modules its permissions allow", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText("المستخدمون والصلاحيات", { exact: true })).toBeVisible();
    await expect(page.getByText("الصفحات والمحتوى", { exact: true })).toHaveCount(0);
    await expect(page.getByText("الخدمات والحلول", { exact: true })).toHaveCount(0);
    await expect(page.getByText("مكتبة الوسائط", { exact: true })).toHaveCount(0);
  });
});

test("each role is enforced by the API, not only by hidden navigation", async ({ browser }) => {
  const statuses = async (role: string) => {
    const context = await browser.newContext({ storageState: `e2e/.auth/${role}.json` });
    const probe = {
      pages: (await context.request.get("/api/admin/pages")).status(),
      content: (await context.request.get("/api/admin/content?kind=service")).status(),
      users: (await context.request.get("/api/admin/users")).status()
    };
    await context.close();
    return probe;
  };

  expect(await statuses("admin")).toEqual({ pages: 200, content: 200, users: 200 });
  expect(await statuses("editor")).toEqual({ pages: 200, content: 200, users: 403 });
  expect(await statuses("users")).toEqual({ pages: 403, content: 403, users: 200 });
});
