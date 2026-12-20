import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3011;
const API_PORT = 4505;

export default defineConfig({
  testDir: "./tests/social/e2e",
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  // Keep reporter deterministic for local/CI smoke and avoid generating
  // html report artifacts that can interfere with Tailwind source scanning.
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "smoke",
      grep: /@smoke/,
      use: {
        ...devices["Desktop Chrome"],
      },
    },
    {
      name: "full",
      grepInvert: /@skip-full/,
      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
  webServer: [
    {
      command: `node ./tests/social/e2e/mock-social-api-server.mjs --port ${API_PORT}`,
      port: API_PORT,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${APP_PORT}`,
      port: APP_PORT,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        NEXT_PUBLIC_API_URL: `http://127.0.0.1:${API_PORT}`,
      },
    },
  ],
});
