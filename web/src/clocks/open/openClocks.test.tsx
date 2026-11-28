import { describe, expect, it } from "vitest";
import { intlWrapper } from "@/test/intl";
import { render, cleanup } from "@testing-library/react";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_OPEN_CLOCK_ID,
  OPEN_CLOCKS,
  OPEN_CLOCK_BY_ID,
  OPEN_CLOCK_COUNT,
  resolveOpenClock,
} from "./registry";
import { openClockProgress, unitsElapsed } from "../progress";
import { formatElapsed, HOUR, MINUTE, SECOND } from "@/lib/time";
import type { OpenClockProps } from "../types";

const baseProps: OpenClockProps = {
  elapsedMs: 754 * SECOND,
  session: 3,
  showSession: true,
  state: "running",
};

describe("open clock registry (ADR 47)", () => {
  /** ADR 42's law, extended to the second roster: completeness, not a count. */
  it("registers every design module exactly once, with unique ids", () => {
    const modules = readdirSync(join(process.cwd(), "src/clocks/open/designs")).filter((f) =>
      f.endsWith(".tsx"),
    );
    expect(OPEN_CLOCKS).toHaveLength(modules.length);
    expect(OPEN_CLOCK_COUNT).toBe(OPEN_CLOCKS.length);
    expect(new Set(OPEN_CLOCKS.map((c) => c.id)).size).toBe(OPEN_CLOCK_COUNT);
    expect(new Set(OPEN_CLOCKS.map((c) => c.component.name))).toEqual(
      new Set(modules.map((f) => f.replace(/\.tsx$/, ""))),
    );
  });

  it("gives every entry a component and both scheme palettes", () => {
    for (const clock of OPEN_CLOCKS) {
      expect(typeof clock.component).toBe("function");
      expect(clock.name).toBeTruthy();
      for (const scheme of ["light", "dark"] as const) {
        const palette = clock.theme[scheme];
        for (const key of ["background", "ink", "accent", "onAccent", "muted"] as const) {
          expect(palette[key], `${clock.id}.${scheme}.${key}`).toMatch(/^#[0-9a-f]{6}$/i);
        }
      }
      expect(clock.theme.light.background).not.toBe(clock.theme.dark.background);
    }
  });

  it("keeps the capability flags honest", () => {
    // Both native schemes are represented, and the session flag is a decision
    // exercised both ways — same clauses as the countdown roster's test.
    for (const scheme of ["light", "dark"] as const) {
      expect(OPEN_CLOCKS.some((c) => c.nativeScheme === scheme), scheme).toBe(true);
    }
    expect(OPEN_CLOCKS.some((c) => c.showsSession)).toBe(true);
    expect(OPEN_CLOCKS.some((c) => !c.showsSession)).toBe(true);
  });

  it("falls back to Sweep for an unknown id", () => {
    expect(resolveOpenClock("nope").id).toBe(DEFAULT_OPEN_CLOCK_ID);
    expect(resolveOpenClock(null).id).toBe(DEFAULT_OPEN_CLOCK_ID);
    expect(resolveOpenClock("zen").id).toBe("zen");
    expect(OPEN_CLOCK_BY_ID[DEFAULT_OPEN_CLOCK_ID]).toBeDefined();
  });
});

describe("openClockProgress (ADR 47)", () => {
  it("formats elapsed with floor rounding and no cap", () => {
    expect(openClockProgress(0).time).toBe("0:00");
    // Floor: a part-second reads as the second it has completed, not the one
    // it is inside — a stopwatch must not show 0:01 at Start (ADR 02 mirrored).
    expect(openClockProgress(999).time).toBe("0:00");
    expect(openClockProgress(754 * SECOND).time).toBe("12:34");
    expect(openClockProgress(59 * MINUTE + 59.4 * SECOND).time).toBe("59:59");
    expect(openClockProgress(HOUR).time).toBe("1:00:00");
    expect(openClockProgress(3 * HOUR + 5 * MINUTE + 6 * SECOND).time).toBe("3:05:06");
    // No 99:59 clamp — MAX_DISPLAY_SECONDS is a countdown law.
    expect(openClockProgress(101 * MINUTE).time).toBe("1:41:00");
  });

  it("splits minutes and seconds for the split-digit designs", () => {
    const p = openClockProgress(754 * SECOND);
    expect(p.minutes).toBe("12");
    expect(p.seconds).toBe("34");
    expect(p.elapsedSeconds).toBe(754);
    expect(p.elapsedMinutes).toBe(12);
    // Minutes are total whole minutes, not minutes-within-the-hour.
    expect(openClockProgress(90 * MINUTE).minutes).toBe("90");
  });

  it("moves the cyclic fractions within a single second, digits not at all", () => {
    const a = openClockProgress(10 * MINUTE);
    const b = openClockProgress(10 * MINUTE + 16);
    expect(b.secondFraction).toBeGreaterThan(a.secondFraction);
    expect(b.minuteFraction).toBeGreaterThan(a.minuteFraction);
    expect(b.time).toBe(a.time);
    expect(b.elapsedSeconds).toBe(a.elapsedSeconds);
  });

  it("wraps every cycle back to zero", () => {
    expect(openClockProgress(MINUTE).minuteFraction).toBe(0);
    expect(openClockProgress(HOUR).hourFraction).toBe(0);
    expect(openClockProgress(30 * SECOND).minuteFraction).toBeCloseTo(0.5);
    expect(openClockProgress(30 * MINUTE).hourFraction).toBeCloseTo(0.5);
  });

  it("clamps negatives to zero rather than showing time undone", () => {
    expect(openClockProgress(-5 * SECOND).time).toBe("0:00");
    expect(openClockProgress(-5 * SECOND).secondFraction).toBe(0);
  });

  it("floors earned units and caps the layout", () => {
    expect(unitsElapsed(0, 60)).toBe(0);
    expect(unitsElapsed(59, 60)).toBe(0); // an unearned token is a lie
    expect(unitsElapsed(60, 60)).toBe(1);
    expect(unitsElapsed(3 * 60 * 60, 60)).toBe(25); // capped (ADR 07's ceiling)
    expect(unitsElapsed(50 * 60, 300, 8)).toBe(8);
  });

  it("matches the shared formatter", () => {
    expect(openClockProgress(754 * SECOND).time).toBe(formatElapsed(754));
  });
});

describe("every open clock renders (ADR 47)", () => {
  const instants = [
    0,
    1,
    500,
    754 * SECOND,
    (59 * 60 + 59) * SECOND + 499,
    HOUR,
    3 * HOUR + 754 * SECOND,
  ];

  it("across the elapsed instants without throwing", () => {
    for (const clock of OPEN_CLOCKS) {
      const Component = clock.component;
      for (const elapsedMs of instants) {
        expect(() =>
          render(<Component {...baseProps} elapsedMs={elapsedMs} />, { wrapper: intlWrapper }),
        ).not.toThrow();
        cleanup();
      }
    }
  });

  it("shows the shared formatter's elapsed text wherever a time is displayed", () => {
    for (const clock of OPEN_CLOCKS) {
      const Component = clock.component;
      const { container } = render(<Component {...baseProps} elapsedMs={754 * SECOND} />, {
        wrapper: intlWrapper,
      });
      const text = container.textContent ?? "";
      const expected = formatElapsed(754);
      const [mm, ss] = expected.split(":");
      // Split-digit designs put minutes and seconds on separate lines;
      // unit-count designs (pebbles, tokens) legitimately show no digits.
      const showsDigits = /\d/.test(text);
      if (showsDigits && (text.includes(":") || text.includes(mm))) {
        expect(
          text.includes(expected) || (text.includes(mm) && text.includes(ss)),
          `${clock.id} should show ${expected}`,
        ).toBe(true);
      }
      cleanup();
    }
  });

  it("hides the session element on every flagged clock when showSession is off", () => {
    for (const clock of OPEN_CLOCKS) {
      const Component = clock.component;
      const on = render(<Component {...baseProps} session={7} showSession />, {
        wrapper: intlWrapper,
      });
      const shown = on.queryAllByTestId("clock-session").length > 0;
      expect(shown, `${clock.id} showsSession=${clock.showsSession}`).toBe(clock.showsSession);
      if (shown) {
        expect(on.getByTestId("clock-session").textContent).toContain("7");
        expect(on.getByTestId("clock-session").textContent).not.toMatch(/7\s*\/\s*\d/);
      }
      cleanup();

      const off = render(<Component {...baseProps} session={7} showSession={false} />, {
        wrapper: intlWrapper,
      });
      expect(off.queryAllByTestId("clock-session")).toHaveLength(0);
      cleanup();
    }
  });

  it("is pure: the same props render identical markup twice", () => {
    for (const clock of OPEN_CLOCKS) {
      const Component = clock.component;
      const first = render(<Component {...baseProps} />, { wrapper: intlWrapper }).container
        .innerHTML;
      cleanup();
      const second = render(<Component {...baseProps} />, { wrapper: intlWrapper }).container
        .innerHTML;
      cleanup();
      expect(second, clock.id).toBe(first);
    }
  });
});

describe("purity, enforced (ADR 47)", () => {
  it("no open clock source references Date.now, new Date or Math.random", () => {
    const dir = join(process.cwd(), "src/clocks/open/designs");
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith(".tsx"))
      .filter((f) => /Date\.now|new Date\(|Math\.random/.test(readFileSync(join(dir, f), "utf8")));
    expect(offenders).toEqual([]);
  });

  it("no open clock imports the countdown's progress or props", () => {
    const dir = join(process.cwd(), "src/clocks/open/designs");
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith(".tsx"))
      .filter((f) => {
        const source = readFileSync(join(dir, f), "utf8");
        return /\bclockProgress\b|\bClockProps\b(?!.*Open)/.test(source);
      });
    expect(offenders).toEqual([]);
  });
});
