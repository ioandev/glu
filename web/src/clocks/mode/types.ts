import type { ReactNode, RefObject } from "react";
import type { ClockTheme } from "@/theme/palette";
import type { TimerStatus } from "@/store/types";

/**
 * The seam between the two rosters (ADR 48).
 *
 * `@mode/clocks` resolves to `countdown.tsx` in a GLU build and `open.tsx` in
 * an ISA build — a **bundler alias**, not a runtime branch, which is what
 * keeps 86 countdown designs (and the takeover) out of the ISA bundle and the
 * 40 open designs out of GLU's. Both modules `satisfies ClockModeModule`, so
 * a missing export is a compile error rather than a blank clock slot.
 *
 * The stage is the important half: it owns the per-frame hook and the props
 * shape, so nothing above it — `ClockGallery`, the store, the chrome layer —
 * has to know whether this build's clocks take `remainingMs` or `elapsedMs`.
 */
export interface ClockRosterEntry {
  id: string;
  name: string;
  theme: ClockTheme;
  showsSession: boolean;
}

/**
 * Everything `ClockGallery` needs for one paint, from **one** hook call — the
 * single-tick structure ADR 21 depends on (a second `useCountdown` instance
 * would let the flood and the digits disagree by a frame).
 */
export interface ClockFrameApi {
  status: TimerStatus;
  /** ADR 21's phase. Always `"off"` in ISA, which has no end to flood for. */
  takeoverPhase: string;
  takeoverCovered: boolean;
  onTakeoverPress: () => void;
  /** One clock face at the current instant, in this mode's props shape. */
  renderClock(clockId: string, session: number, showSession: boolean): ReactNode;
  /** The overlay, or nothing at all in the mode that has no takeover. */
  renderTakeoverOverlay(originRef: RefObject<HTMLDivElement | null>): ReactNode;
}

/**
 * What `@mode/clocks` exports — **data only**. The per-frame half is a
 * separate entry (`@mode/frame`, typed by `ClockFrameApi` above) precisely so
 * this one can stay free of store and hook imports; see `countdown.ts` for the
 * evaluation cycle that split them.
 */
export interface ClockModeModule {
  /** The roster, in flip order (ADR 08). */
  CLOCKS: readonly ClockRosterEntry[];
  /** Derived, never written down (ADR 42). */
  CLOCK_COUNT: number;
  DEFAULT_CLOCK_ID: string;
  resolveClock(id: string | null | undefined): ClockRosterEntry;
  CLOCK_THEME_BY_ID: Record<string, ClockTheme>;
}
