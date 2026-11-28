import { expect, readBlob, seed, test } from "../e2e/fixtures";

/**
 * ISA's core surface (ADR 48). The GLU suite is not duplicated here — what is
 * worth spending wall-clock on is the handful of things that are *different*
 * about the open timer, plus the ones that would be silently wrong if the
 * mode seam misfired.
 */

test.describe("app loads under /isa", () => {
  test("@smoke serves the app with no 404s and a clean console", async ({
    page,
    open,
    consoleErrors,
  }) => {
    await page.route("**/isa/api/auth/todoist/status", (route) =>
      route.fulfill({ json: { authenticated: false } }),
    );

    const failures: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    });

    await open();

    await expect(page.getByTestId("clock-slot")).toBeVisible();
    expect(failures, "no request may 404 during load").toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("every navigation stays under the basePath", async ({ page, open }) => {
    await open();
    expect(new URL(page.url()).pathname.startsWith("/isa")).toBe(true);
  });

  test("@smoke the health endpoint answers under the basePath, naming the mode", async ({
    request,
    baseURL,
  }) => {
    const response = await request.get(new URL("healthz", baseURL).toString());
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, mode: "isa" });
  });
});

test.describe("the timer counts up", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test("@smoke from zero, and keeps going with no end to reach", async ({ page, open }) => {
    await open();

    await expect(page.getByTestId("clock-slot")).toContainText("0:00");
    await page.getByRole("button", { name: "Start" }).click();

    await page.clock.fastForward("00:30");
    await expect(page.getByTestId("clock-slot")).toContainText("0:30");

    // Past every countdown length the ladder ever offered.
    await page.clock.fastForward("01:30:00");
    await expect(page.getByTestId("clock-slot")).toContainText("1:30:30");
    await expect.poll(async () => (await readBlob(page))?.status).toBe("running");
  });

  test("shows h:mm:ss only once it has to, and floors the seconds", async ({ page, open }) => {
    await open();
    await page.getByRole("button", { name: "Start" }).click();

    // Floor: half a second in is still 0:00, where a countdown would ceil.
    await page.clock.fastForward(500);
    await expect(page.getByTestId("clock-slot")).toContainText("0:00");

    await page.clock.fastForward("59:59");
    await expect(page.getByTestId("clock-slot")).toContainText("59:59");
    await page.clock.fastForward("00:01");
    await expect(page.getByTestId("clock-slot")).toContainText("1:00:00");
  });

  test("pause holds the elapsed time, resume carries on from it", async ({ page, open }) => {
    await open();

    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("02:00");
    await page.getByRole("button", { name: "Pause" }).click();

    await page.clock.fastForward("05:00");
    await expect(page.getByTestId("clock-slot")).toContainText("2:00");

    await page.getByRole("button", { name: "Resume" }).click();
    await page.clock.fastForward("01:00");
    await expect(page.getByTestId("clock-slot")).toContainText("3:00");
  });
});

test.describe("stop is the completion", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test("@smoke a run past the threshold records a session of the time run", async ({
    page,
    open,
  }) => {
    await open();

    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("25:00");
    await page.getByRole("button", { name: "Stop" }).click();

    await expect
      .poll(async () => (await readBlob(page))?.day?.sessions?.length)
      .toBe(1);
    const blob = await readBlob(page);
    // A stopwatch measures real elapsed time, so the recorded figure carries
    // the few milliseconds of wall clock between the click and the fake
    // clock's jump. Asserting the exact millisecond would be asserting the
    // test harness, not the app.
    expect(blob.day.sessions[0].durationMs).toBeGreaterThanOrEqual(25 * 60_000);
    expect(blob.day.sessions[0].durationMs).toBeLessThan(25 * 60_000 + 5_000);
    expect(blob.status).toBe("idle");
  });

  test("a run below the threshold records nothing at all", async ({ page, open }) => {
    await open();

    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("00:20");
    await page.getByRole("button", { name: "Stop" }).click();

    await expect.poll(async () => (await readBlob(page))?.status).toBe("idle");
    expect((await readBlob(page)).day.sessions).toHaveLength(0);
  });

  test("the clock returns to zero, ready for the next run", async ({ page, open }) => {
    await open();
    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("10:00");
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByTestId("clock-slot")).toContainText("0:00");
  });
});

test.describe("± corrects the elapsed time", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test("is absent at idle and present during a run", async ({ page, open }) => {
    await open();
    // ADR 37's law: a control nobody can use is no control, not a disabled one.
    await expect(page.getByRole("button", { name: "Add 5 minutes" })).toHaveCount(0);

    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByRole("button", { name: "Add 5 minutes" })).toBeVisible();
  });

  test("shifts what the clock shows and what gets recorded", async ({ page, open }) => {
    await open();
    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("10:00");

    await page.getByRole("button", { name: "Add 5 minutes" }).click();
    await expect(page.getByTestId("clock-slot")).toContainText("15:00");

    await page.getByRole("button", { name: "Stop" }).click();
    await expect.poll(async () => (await readBlob(page))?.day?.sessions?.length).toBe(1);
    const recorded = (await readBlob(page)).day.sessions[0].durationMs;
    expect(recorded).toBeGreaterThanOrEqual(15 * 60_000);
    expect(recorded).toBeLessThan(15 * 60_000 + 5_000);
  });

  test("never takes the elapsed time below zero", async ({ page, open }) => {
    await open();
    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("01:00");

    await page.getByRole("button", { name: "Subtract 5 minutes" }).click();
    await expect(page.getByTestId("clock-slot")).toContainText("0:00");
  });
});

test.describe("the keyboard (ADR 06, as ADR 48 re-reads it)", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test("s stops and records; n discards", async ({ page, open }) => {
    await open();

    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("05:00");
    await page.keyboard.press("s");
    await expect.poll(async () => (await readBlob(page))?.day?.sessions?.length).toBe(1);

    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("05:00");
    await page.keyboard.press("n");
    // Still running — `n` starts a fresh run — but nothing new was recorded.
    await expect.poll(async () => (await readBlob(page))?.status).toBe("running");
    expect((await readBlob(page)).day.sessions).toHaveLength(1);
    await expect(page.getByTestId("clock-slot")).toContainText("0:00");
  });

  test("p pauses and resumes", async ({ page, open }) => {
    await open();
    await page.getByRole("button", { name: "Start" }).click();
    await page.clock.fastForward("01:00");

    await page.keyboard.press("p");
    await expect.poll(async () => (await readBlob(page))?.status).toBe("paused");
    await page.keyboard.press("p");
    await expect.poll(async () => (await readBlob(page))?.status).toBe("running");
  });
});

test.describe("ISA's storage is its own (ADR 46)", () => {
  test("writes under isa:v2", async ({ page, open }) => {
    await open();
    const keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys).toContain("isa:v2");
    expect(keys.some((k) => k.startsWith("glu:v"))).toBe(false);
  });

  test("a planted GLU blob never enters ISA", async ({ page, open }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "glu:v2",
        JSON.stringify({
          state: { hasEnteredApp: true, activeClockId: "halo", day: { startedAt: 1, sessions: [{ endedAt: 1, durationMs: 1, environment: {} }] } },
          version: 2,
        }),
      );
    });
    await open();

    // GLU's session history is invisible here, and `halo` is not even a clock
    // this roster has — the slot paints an open design instead. Read from the
    // DOM rather than the blob: an untouched ISA blob is the gate's stub until
    // the first write, which would make a blob assertion pass vacuously.
    await expect(page.getByTestId("clock-slot")).not.toHaveAttribute("data-clock-id", "halo");
    await expect(page.getByTestId("session-count")).toContainText("0");

    // And the GLU blob is still sitting there, untouched by this app.
    const gluBlob = await page.evaluate(() => window.localStorage.getItem("glu:v2"));
    expect(gluBlob).toContain("halo");
  });

  test("a seeded ISA blob restores a run in progress", async ({ page, open, seedStorage }) => {
    await page.clock.install();
    await seedStorage(
      seed({
        status: "paused",
        ranMs: 7 * 60_000,
        runningSince: null,
        runId: "run-seeded",
        endAt: null,
        activeClockId: "sweep",
      }),
    );
    await open();
    await expect(page.getByTestId("clock-slot")).toContainText("7:00");
  });
});
