import { defineConfig, devices } from "@playwright/test";

/**
 * ADR 09. The suite runs against the **production build** — dev mode forgives
 * what prod does not, and prod-under-`basePath` is a primary target here.
 *
 * `E2E_BASE_URL` parameterises the target so the identical suite later smoke-
 * tests `https://ioan.dev/glu` (ADR 16's deploy job) instead of growing its own.
 */
/**
 * Which app this run drives (ADR 48). `E2E_APP_MODE=isa` switches the base
 * path, the spec directory and the build the web server produces — one config,
 * two suites, because everything else about driving them is identical.
 */
const APP_MODE = process.env.E2E_APP_MODE === "isa" ? "isa" : "glu";
const IS_OPEN = APP_MODE === "isa";

const PORT = Number(process.env.E2E_PORT ?? (IS_OPEN ? 3211 : 3210));
const LOCAL_BASE = `http://localhost:${PORT}/${APP_MODE}/`;
const baseURL = process.env.E2E_BASE_URL ?? LOCAL_BASE;
const usesLocalServer = !process.env.E2E_BASE_URL;

/** The two real targets — tablet and half-tablet. Nothing more. */
const TABLET = { width: 1180, height: 820 };
const HALF_TABLET = { width: 590, height: 900 };

export default defineConfig({
  testDir: IS_OPEN ? "./e2e-isa" : "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 1,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  timeout: 30_000,
  expect: { timeout: 7_000 },

  use: {
    baseURL,
    // Trace only on retry: cheap when green, complete when red.
    trace: "on-first-retry",
    video: "off",
  },

  projects: [
    {
      name: "chromium-tablet",
      use: { ...devices["Desktop Chrome"], viewport: TABLET },
    },
    {
      name: "chromium-half-tablet",
      use: { ...devices["Desktop Chrome"], viewport: HALF_TABLET, hasTouch: true },
    },
    {
      name: "webkit-tablet",
      use: { ...devices["Desktop Safari"], viewport: TABLET },
    },
    {
      name: "webkit-half-tablet",
      use: { ...devices["Desktop Safari"], viewport: HALF_TABLET, hasTouch: true },
    },
  ],

  webServer: usesLocalServer
    ? {
        // The mode has to be set for the build *and* the start: `basePath` is
        // baked in at build, and `next start` needs the matching `distDir`
        // (ADR 46). Setting it on only one of the two serves the other app.
        // `CLIENT_IP_HEADER` is what lets `fixtures.ts`'s per-test
        // `X-Glu-Client-IP` key the limiter (ADR 24 amendment, 2026-11-23):
        // the app ignores that header unless a deployment names it. A server
        // you reuse locally must have been started with it too.
        command: `NEXT_PUBLIC_APP_MODE=${APP_MODE} npm run build && NEXT_PUBLIC_APP_MODE=${APP_MODE} CLIENT_IP_HEADER=x-glu-client-ip npx next start -p ${PORT}`,
        url: `${LOCAL_BASE}healthz`,
        timeout: 240_000,
        reuseExistingServer: !process.env.CI,
        stdout: "ignore",
        stderr: "pipe",
      }
    : undefined,
});
