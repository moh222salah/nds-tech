/**
 * Boots the real stack for the browser end-to-end suite: the Laravel API against a
 * migrated, seeded database, then the Next.js production server pointed at it.
 *
 * The suite used to run against a mock API (start-test-servers.mjs). Nothing here
 * fakes a response: if the API is not healthy, the run fails.
 */
import { spawn } from "node:child_process";
import { cp } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.resolve(here, "../../api");
const webDir = path.resolve(here, "..");

const php = process.env.E2E_PHP ?? "php";
const apiPort = process.env.E2E_API_PORT ?? "8000";
const webPort = process.env.E2E_WEB_PORT ?? "3100";
const apiBase = `http://127.0.0.1:${apiPort}/api`;

const children = [];

function start(command, args, options) {
  const child = spawn(command, args, { stdio: "inherit", ...options });
  children.push(child);
  child.on("exit", (code) => {
    if (code !== 0 && code !== null) console.error(`[e2e] ${command} exited with ${code}`);
  });
  return child;
}

function stop() {
  for (const child of children) {
    if (!child.killed) child.kill("SIGTERM");
  }
}

process.on("SIGTERM", stop);
process.on("SIGINT", stop);
process.on("exit", stop);

async function refuseIfBusy(url, label) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(1500) });
  } catch {
    return;
  }
  throw new Error(`[e2e] ${label} is already answering at ${url}; stop the process using that port first`);
}

async function waitFor(url, label, attempts = 90) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(1000);
  }
  throw new Error(`[e2e] ${label} did not become ready at ${url}`);
}

await refuseIfBusy(`${apiBase}/v1/health`, "something else on the API port");
await refuseIfBusy(`http://127.0.0.1:${webPort}/admin/login`, "something else on the web port");

// The build is a standalone server; its static assets are copied the way the Dockerfile does it.
await cp(path.join(webDir, ".next/static"), path.join(webDir, ".next/standalone/.next/static"), { recursive: true, force: true });
await cp(path.join(webDir, "public"), path.join(webDir, ".next/standalone/public"), { recursive: true, force: true });

// Login, contact and trial endpoints are rate limited; a previous run must not decide this one.
await new Promise((resolve) => {
  const clear = spawn(php, ["artisan", "cache:clear"], { cwd: apiDir, stdio: "inherit", env: process.env });
  clear.on("exit", resolve);
});

start(php, ["artisan", "serve", "--host=127.0.0.1", `--port=${apiPort}`], {
  cwd: apiDir,
  env: { ...process.env, APP_URL: `http://127.0.0.1:${apiPort}`, PHP_CLI_SERVER_WORKERS: "4" }
});

await waitFor(`${apiBase}/v1/health`, "the API");

start(process.execPath, [".next/standalone/server.js"], {
  cwd: webDir,
  env: {
    ...process.env,
    HOSTNAME: "127.0.0.1",
    PORT: webPort,
    API_BASE_URL: apiBase,
    NEXT_PUBLIC_API_BASE_URL: apiBase,
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${webPort}`
  }
});

await waitFor(`http://127.0.0.1:${webPort}/admin/login`, "the web server");
console.log("[e2e] real stack ready");
