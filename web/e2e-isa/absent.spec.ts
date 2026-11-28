import type { Page } from "@playwright/test";
import { expect, test } from "../e2e/fixtures";

/** The drawer → Settings path, same as the GLU suite's own helper. */
async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Open header" }).click();
  await page.getByRole("dialog").getByText("Settings").click();
  await expect(page.getByRole("button", { name: "Close settings" })).toBeVisible();
  return page.getByRole("dialog").last();
}

/**
 * What ISA deliberately does *not* have (ADR 48).
 *
 * These are the assertions that catch a mode seam that silently fell back to
 * the countdown build — a preset row nobody asked for is a louder symptom than
 * a clock showing the wrong number, and easier to miss by eye.
 */

test.describe("no length to choose", () => {
  test("there is no preset row", async ({ page, open }) => {
    await open();
    // ADR 02's ladder, by its accessible names.
    for (const label of ["20m", "45m", "60m"]) {
      await expect(page.getByRole("button", { name: label, exact: true })).toHaveCount(0);
    }
  });
});

test.describe("nothing arrives on a schedule", () => {
  test("no final-countdown takeover, however long the run goes", async ({ page, open }) => {
    await page.clock.install();
    await open();
    await page.getByRole("button", { name: "Start" }).click();

    // The countdown's takeover engages inside the last minute; ISA has no last
    // minute, so no elapsed time may ever produce one.
    for (const jump of ["00:59", "24:00", "01:00:00"]) {
      await page.clock.fastForward(jump);
    }
    await expect(page.locator("[data-takeover]")).toHaveAttribute("data-takeover", "off");
  });

  test("Settings offers no alert sounds or notification switch", async ({ page, open }) => {
    await open();
    const settings = await openSettings(page);

    await expect(settings.getByRole("region", { name: /alerts/i })).toHaveCount(0);
    await expect(settings.getByRole("switch", { name: /notify me/i })).toHaveCount(0);
  });

  test("Settings still offers the minimum-time ladder, which now gates sessions", async ({
    page,
    open,
  }) => {
    await open();
    const settings = await openSettings(page);
    // ADR 48 gave this ladder a second job: below it, a stopped run records no
    // session either. The row itself is ADR 28's, unchanged.
    await expect(settings.getByRole("region", { name: "Time comment settings" })).toBeVisible();
    await expect(settings.getByText("Minimum time to log")).toBeVisible();
  });
});

test.describe("the service worker (ADR 33, restated by ADR 48)", () => {
  test("is registered at ISA's own scope", async ({ page, open }) => {
    await open();
    const scope = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration("/isa/");
      return registration?.scope ?? null;
    });
    expect(scope).not.toBeNull();
    expect(new URL(scope!).pathname).toBe("/isa/");
  });

  test("has no fetch handler — the law ADR 04 wrote and ADR 33 kept", async ({
    request,
    baseURL,
  }) => {
    const response = await request.get(new URL("sw.js", baseURL).toString());
    expect(response.status()).toBe(200);
    const source = await response.text();
    expect(source).not.toMatch(/addEventListener\(\s*["']fetch["']/);
    expect(source).toMatch(/notificationclick/);
  });
});
