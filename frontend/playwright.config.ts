import { defineConfig } from "@playwright/test";

const port = 3100;
const ci = !!process.env.CI;
const phone = { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true };
const desktop = { viewport: { width: 1280, height: 800 } };
const appWide = "app-wide.spec.ts";

// Runs the real backend, serving the built frontend, against the dev database.
// `scripts/check --all` builds the frontend and recreates the `e2e` database first.
export default defineConfig({
  testDir: "e2e",
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // More browsers than this run a PC with 16 GB out of memory.
  workers: 2,
  reporter: "line",
  // Screenshots are only comparable on the machine type that took them (Windows).
  ignoreSnapshots: ci,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    // Otherwise screenshots catch spinners and color changes halfway.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "phone", use: phone, testIgnore: appWide },
    { name: "desktop", use: desktop, testIgnore: appWide },
    // These change settings every other test would see, so they run last, one after the other.
    { name: "app-wide-phone", use: phone, testMatch: appWide, dependencies: ["phone", "desktop"] },
    {
      name: "app-wide-desktop",
      use: desktop,
      testMatch: appWide,
      dependencies: ["app-wide-phone"],
    },
  ],
  webServer: {
    command: "cargo run --quiet",
    cwd: "../backend",
    url: `http://127.0.0.1:${port}/api/health`,
    timeout: 300_000,
    env: {
      LISTEN_ADDR: `127.0.0.1:${port}`,
      DATABASE_URL: "postgres://postgres:dev@127.0.0.1:5433/e2e",
    },
  },
});
