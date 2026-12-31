import { test as setup } from "@playwright/test";
import { accounts, signIn } from "./accounts";

/**
 * Signs in once per role through the real form and saves the session, so the suite
 * does not hammer the login throttle and every test starts from a real session.
 */
for (const [role, account] of Object.entries({ admin: accounts.admin, editor: accounts.editor, users: accounts.users })) {
  setup(`signs in as ${role}`, async ({ page }) => {
    await signIn(page, account);
    await page.context().storageState({ path: `e2e/.auth/${role}.json` });
  });
}
