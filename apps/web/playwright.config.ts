import { defineConfig, devices } from "@playwright/test";

const liveBaseURL = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/, retries: 0 },
    {
      name: "chromium",
      dependencies: ["setup"],
      testIgnore: /auth\.setup\.ts/,
      use: { ...devices["Desktop Chrome"] }
    }
  ],
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  expect: { timeout: 15_000 },
  use: {
    baseURL: liveBaseURL || "http://127.0.0.1:3100",
    trace: "retain-on-failure"
  },
  ...(liveBaseURL ? {} : {
    webServer: {
      command: "node e2e/start-real-stack.mjs",
      url: "http://127.0.0.1:3100/admin/login",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        E2E_PHP: process.env.E2E_PHP ?? "php",
        API_BASE_URL: "http://127.0.0.1:8000/api",
        NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:8000/api"
      }
    }
  })
});
