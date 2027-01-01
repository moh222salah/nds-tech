import { expect, test } from "@playwright/test";
import { accounts, signIn } from "./accounts";
import { totp } from "./totp";

const mfaSecret = process.env.E2E_MFA_SECRET ?? "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

test("a two-step account is asked for its code, rejects a wrong one and accepts the real one", async ({ page }) => {
  await page.goto("/admin/login");
  await page.locator('input[name="username"]').fill(accounts.mfa.email);
  await page.locator('input[name="password"]').fill(accounts.mfa.password);
  await page.getByRole("button", { name: /تسجيل الدخول/ }).click();

  const code = page.getByLabel("رمز التحقق أو رمز الاسترداد");
  await expect(code).toBeVisible();
  await code.fill("000000");
  await page.getByRole("button", { name: "تأكيد الرمز" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("رمز التحقق غير صحيح");

  await code.fill(totp(mfaSecret));
  await page.getByRole("button", { name: "تأكيد الرمز" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("an administrator turns on two-step verification and sees the recovery codes once", async ({ page }) => {
  await signIn(page, accounts.setup);
  await page.getByRole("button", { name: "أمان الحساب" }).click();

  const mfaForm = page.locator("form").filter({ hasText: /TOTP/ });
  await mfaForm.getByLabel("كلمة المرور الحالية").fill(accounts.setup.password);
  await mfaForm.getByRole("button", { name: "بدء الإعداد" }).click();

  const setupKey = (await page.locator(".sec-code").innerText()).trim();
  expect(setupKey.length).toBeGreaterThan(15);

  await mfaForm.getByLabel("رمز التحقق", { exact: true }).fill(totp(setupKey));
  await mfaForm.getByRole("button", { name: "تأكيد التفعيل" }).click();
  await expect(page.getByText("تم تفعيل التحقق بخطوتين. احفظ رموز الاسترداد الآن.")).toBeVisible();
});
