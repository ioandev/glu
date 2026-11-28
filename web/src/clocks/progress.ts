import {
  elapsedWholeSeconds,
  formatElapsed,
  formatMmSs,
  remainingSeconds,
  SECOND,
  MINUTE,
  HOUR,
} from "@/lib/time";

export interface ClockProgress {
  /** 0 → nothing elapsed, 1 → the run is over. Continuous, not per-second. */
  elapsedFraction: number;
  /** 1 → the full duration is still ahead, 0 → none is. */
  remainingFraction: number;
  /** mm:ss, from ADR 02's shared formatter — no clock grows its own. */
  time: string;
  minutes: string;
  seconds: string;
  /** The whole seconds the digits show — ceiling-rounded, for discrete units. */
  remainingSeconds: number;
  /** Whole seconds of the run's total. */
  totalSeconds: number;
  /** Whole minutes of the run's total, clamped to a sane unit count. */
  totalMinutes: number;
}

/**
 * Fill direction is decided **once, here**. The design-canvas driver treats its
 * `progress` prop as *elapsed*; GLU's source of truth is *remaining*, and one
 * hand-rolled inversion per design is how off-by-one-direction bugs ship (ADR 07).
 *
 * The split of resolutions is decided here too (amended 2026-07-25): the
 * fractions are continuous in milliseconds so geometry moves every frame, the
 * digits stay on ADR 02's ceiling-rounded whole second so they read as a clock.
 * A design that wants discrete units counts them off `remainingSeconds`.
 */
export function clockProgress(remainingMs: number, totalMs: number): ClockProgress {
  const total = Math.max(1, totalMs);
  const remaining = Math.min(total, Math.max(0, remainingMs));
  const remainingFraction = remaining / total;
  const time = formatMmSs(remainingSeconds(remaining));
  const [minutes, seconds] = time.split(":");
  return {
    elapsedFraction: 1 - remainingFraction,
    remainingFraction,
    time,
    minutes,
    seconds,
    remainingSeconds: remainingSeconds(remaining),
    totalSeconds: Math.round(total / SECOND),
    totalMinutes: Math.max(1, Math.round(total / MINUTE)),
  };
}

/**
 * Unit counts derive from the total, capped: a 5-minute run showing 25 dots is a
 * lie, and a 99-minute run must not overflow the layout (ADR 07).
 */
export function unitCount(totalSeconds: number, max = 25): number {
  return Math.min(max, Math.max(1, Math.round(Math.max(1, totalSeconds) / 60)));
}

/* ------------------------------------------------------------------------- *
 * The open roster (ADR 47). This file stays the ONE home of fill/denominator
 * law — which is exactly why the open helpers live here rather than in an
 * `open/progress.ts`: `clockProgress` speaks remaining-over-total, this half
 * speaks elapsed-mod-cycle, and no design ever hand-rolls either.
 * ------------------------------------------------------------------------- */

export interface OpenClockProgress {
  /** `0:00` → `59:59` → `1:00:00` → `h:mm:ss` — floor-rounded, uncapped. */
  time: string;
  /** Total whole minutes elapsed, unpadded — designs pad if their art needs. */
  minutes: string;
  /** Seconds within the current minute, zero-padded. */
  seconds: string;
  /** Floor whole seconds — the discrete-unit base, like `remainingSeconds`. */
  elapsedSeconds: number;
  /** Floor whole minutes. */
  elapsedMinutes: number;
  /**
   * The cyclic fractions are this sheet's substitute for a denominator: an
   * open run has no total to fill against, but a loop is a denominator the
   * design brings with it (ADR 47). Continuous in milliseconds, same reason
   * the countdown fractions are — geometry moves every frame, digits tick.
   */
  secondFraction: number;
  minuteFraction: number;
  hourFraction: number;
}

export function openClockProgress(elapsedMs: number): OpenClockProgress {
  const ms = Math.max(0, elapsedMs);
  const elapsedSeconds = elapsedWholeSeconds(ms);
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  return {
    time: formatElapsed(elapsedSeconds),
    minutes: String(elapsedMinutes),
    seconds: String(elapsedSeconds % 60).padStart(2, "0"),
    elapsedSeconds,
    elapsedMinutes,
    secondFraction: (ms % SECOND) / SECOND,
    minuteFraction: (ms % MINUTE) / MINUTE,
    hourFraction: (ms % HOUR) / HOUR,
  };
}

/**
 * `unitCount`'s open twin (ADR 47): how many pebbles/tokens/floors the run has
 * earned so far — floored, never rounded up (an unearned token is a lie), and
 * capped so a marathon does not draw off the card (ADR 07's ceiling).
 */
export function unitsElapsed(elapsedSeconds: number, unitSeconds: number, max = 25): number {
  return Math.min(max, Math.floor(Math.max(0, elapsedSeconds) / Math.max(1, unitSeconds)));
}
