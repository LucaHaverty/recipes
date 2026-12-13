import { defineConfig } from "@playwright/test";

const port = 3100;
const ci = !!process.env.CI;

// Runs the real backend, serving the built frontend, against the dev database.
// `scripts/check --all` builds the frontend and recreates the `e2e` database first.
export default defineConfig({
  testDir: "e2e",
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: "line",
  // Screenshots are only comparable on the machine type that took them (Windows).
  ignoreSnapshots: ci,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "phone",
      use: { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true },
    },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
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
