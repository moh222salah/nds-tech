import { expect, type Page } from "@playwright/test";

/** Credentials for the accounts the API's end-to-end seeder creates. Nothing here is a production password. */
export const accounts = {
  admin: { email: process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@nds.test", password: process.env.E2E_ADMIN_PASSWORD ?? "e2e-test-password-1234" },
  editor: { email: process.env.E2E_EDITOR_EMAIL ?? "e2e-editor@nds.test", password: process.env.E2E_EDITOR_PASSWORD ?? "e2e-editor-password-1234" },
  users: { email: process.env.E2E_USERS_EMAIL ?? "e2e-users@nds.test", password: process.env.E2E_USERS_PASSWORD ?? "e2e-users-password-1234" },
  mfa: { email: process.env.E2E_MFA_EMAIL ?? "e2e-mfa@nds.test", password: process.env.E2E_MFA_PASSWORD ?? "e2e-mfa-password-1234" },
  setup: { email: process.env.E2E_SETUP_EMAIL ?? "e2e-setup@nds.test", password: process.env.E2E_SETUP_PASSWORD ?? "e2e-setup-password-1234" }
};

/** The API the browser suite runs against, used only to explain a failed sign-in. */
const apiBase = process.env.E2E_API_URL ?? "http://127.0.0.1:8000/api";

/** The probe asks the API once per run: repeating it would spend the login quota it is trying to explain. */
let probedUpstream = false;

/** Signs in through the real login form and the real API. */
export async function signIn(page: Page, account: { email: string; password: string }): Promise<void> {
  await page.goto("/admin/login");
  await page.locator('input[name="username"]').fill(account.email);
  await page.locator('input[name="password"]').fill(account.password);

  const login = page.waitForResponse((response) =>
    response.url().includes("/api/auth/login") && response.request().method() === "POST"
  );
  await page.getByRole("button", { name: /تسجيل الدخول/ }).click();
  const response = await login;

  if (response.status() !== 200) {
    const alert = await page.locator('[role="alert"]').first().innerText().catch(() => "");
    let detail = "not probed again in this run";

    if (!probedUpstream) {
      probedUpstream = true;
      const direct = await page.request
        .post(`${apiBase}/v1/auth/login`, { data: { email: account.email, password: account.password } })
        .catch(() => null);
      detail = direct ? `${direct.status()} ${(await direct.text()).slice(0, 400)}` : "the API did not answer";
    }

    throw new Error(
      `sign-in for ${account.email} returned ${response.status()} (${alert || "no message shown"}); the API itself said ${detail}`
    );
  }

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator("h1")).toContainText("نظرة عامة");
}
