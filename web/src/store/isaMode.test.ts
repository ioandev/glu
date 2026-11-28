import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * ISA's timer, under the open mode (ADR 48).
 *
 * The mode is a build-time constant, so the suite mocks the one module that
 * reads it — `appMode.ts` is deliberately the single reader precisely so a
 * test can do this. `vi.mock` is hoisted above the imports below, which is
 * what makes the store see the ISA values as it initialises.
 */
vi.mock("@/lib/appMode", () => ({
  APP_MODE: "isa",
  IS_OPEN_TIMER: true,
  APP_BASE_PATH: "/isa",
  APP_NAME: "ISA",
  BLOB_PREFIX: "isa",
}));

const { accumulatedRanMs, onRunEnd, resetGluStore, useGluStore } = await import("./gluStore");
const { MINUTE, SECOND } = await import("@/lib/time");

const store = () => useGluStore.getState();

function freezeClock(at = new Date("2026-07-28T09:00:00.000Z").getTime()) {
  vi.useFakeTimers();
  vi.setSystemTime(at);
  return at;
}

beforeEach(() => {
  resetGluStore();
  window.localStorage.clear();
});

describe("the open timer engine (ADR 48)", () => {
  it("starts with no scheduled end and counts up from zero", () => {
    const t0 = freezeClock();
    store().start();
    expect(store().status).toBe("running");
    expect(store().endAt).toBeNull();
    expect(store().runId).toBeTruthy();
    expect(store().ranMs).toBe(0);
    expect(store().runningSince).toBe(t0);

    vi.setSystemTime(t0 + 90 * SECOND);
    expect(accumulatedRanMs(store(), Date.now())).toBe(90 * SECOND);
  });

  it("accumulates across a pause without counting the paused time", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 60 * SECOND);
    store().pause();
    expect(store().ranMs).toBe(60 * SECOND);

    // Five minutes of being paused are not five minutes of work.
    vi.setSystemTime(t0 + 6 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(60 * SECOND);

    store().start();
    vi.setSystemTime(t0 + 7 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(2 * MINUTE);
  });

  it("keeps running past any countdown's length — nothing expires", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 3 * 60 * MINUTE);
    expect(store().status).toBe("running");
    expect(accumulatedRanMs(store(), Date.now())).toBe(3 * 60 * MINUTE);
  });

  it("never enters finished, even if something calls finish()", () => {
    freezeClock();
    store().start();
    store().finish();
    expect(store().status).toBe("running");
    expect(store().day.sessions).toHaveLength(0);
  });
});

describe("stop is the completion (ADR 48)", () => {
  it("records a session whose duration is the time actually run", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 25 * MINUTE);
    store().stop();

    expect(store().status).toBe("idle");
    expect(store().day.sessions).toHaveLength(1);
    // ADR 05's `durationMs` is the planned length in GLU; ISA has none, so it
    // is the ran time — the same number Todoist is billed.
    expect(store().day.sessions[0].durationMs).toBe(25 * MINUTE);
  });

  it("records nothing below the log threshold", () => {
    const t0 = freezeClock();
    store().start();
    // Default threshold is one minute (ADR 28).
    vi.setSystemTime(t0 + 15 * SECOND);
    store().stop();

    expect(store().day.sessions).toHaveLength(0);
    expect(store().recordedRunIds).toHaveLength(0);
  });

  it("honours a raised threshold", () => {
    const t0 = freezeClock();
    store().setCommentThresholdMinutes(15);
    store().start();
    vi.setSystemTime(t0 + 10 * MINUTE);
    store().stop();
    expect(store().day.sessions).toHaveLength(0);

    store().start();
    vi.setSystemTime(t0 + 30 * MINUTE);
    store().stop();
    expect(store().day.sessions).toHaveLength(1);
  });

  it("emits one run-end event carrying the ran time, threshold or not", () => {
    const t0 = freezeClock();
    const seen: number[] = [];
    const off = onRunEnd((event) => seen.push(event.ranMs));

    store().start();
    vi.setSystemTime(t0 + 5 * SECOND);
    store().stop(); // below the threshold: no session, but ADR 14 still hears

    store().start();
    vi.setSystemTime(t0 + 20 * MINUTE);
    store().stop();

    off();
    expect(seen).toEqual([5 * SECOND, 20 * MINUTE - 5 * SECOND]);
    expect(store().day.sessions).toHaveLength(1);
  });

  it("is idempotent per run — a second stop records nothing more", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 10 * MINUTE);
    store().stop();
    store().stop();
    expect(store().day.sessions).toHaveLength(1);
  });

  it("restart abandons without recording — the one way out of a run", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 30 * MINUTE);
    store().restart();

    expect(store().status).toBe("running");
    expect(store().day.sessions).toHaveLength(0);
    expect(store().ranMs).toBe(0);
    expect(store().endAt).toBeNull();
  });
});

describe("± shifts elapsed, not a length (ADR 48 vs ADR 32)", () => {
  it("adds to the time run, and the recorded session follows", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 10 * MINUTE);

    // "I forgot to start it five minutes ago."
    store().adjust(5 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(15 * MINUTE);

    store().stop();
    expect(store().day.sessions[0].durationMs).toBe(15 * MINUTE);
  });

  it("keeps counting from the shifted value rather than double-counting", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 10 * MINUTE);
    store().adjust(5 * MINUTE);

    vi.setSystemTime(t0 + 11 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(16 * MINUTE);
  });

  it("subtracts, and floors at zero rather than going negative", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 3 * MINUTE);

    store().adjust(-1 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(2 * MINUTE);

    store().adjust(-30 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(0);
  });

  it("works while paused and leaves the run paused", () => {
    const t0 = freezeClock();
    store().start();
    vi.setSystemTime(t0 + 4 * MINUTE);
    store().pause();

    store().adjust(MINUTE);
    expect(store().status).toBe("paused");
    expect(store().ranMs).toBe(5 * MINUTE);
    // Paused time still does not count after the shift.
    vi.setSystemTime(t0 + 40 * MINUTE);
    expect(accumulatedRanMs(store(), Date.now())).toBe(5 * MINUTE);
  });

  it("is a no-op at idle — there is no run to correct", () => {
    freezeClock();
    const before = { ...store() };
    store().adjust(5 * MINUTE);
    expect(store().status).toBe("idle");
    expect(store().ranMs).toBe(before.ranMs);
    expect(store().selectedDuration).toBe(before.selectedDuration);
  });

  it("leaves the preset selection alone — ISA has none to change", () => {
    const t0 = freezeClock();
    const selected = store().selectedDuration;
    store().start();
    vi.setSystemTime(t0 + MINUTE);
    store().adjust(5 * MINUTE);
    expect(store().selectedDuration).toBe(selected);
  });
});

describe("the blob is ISA's own (ADR 46)", () => {
  it("writes under the isa prefix, never glu's", async () => {
    const { blobKey } = await import("./storage");
    expect(blobKey(2)).toBe("isa:v2");
  });
});
