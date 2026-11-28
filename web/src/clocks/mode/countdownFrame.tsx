"use client";

import type { RefObject, ReactNode } from "react";
import { resolveClock } from "../registry";
import { TakeoverOverlay } from "@/components/clock/TakeoverOverlay";
import { useTakeover } from "@/components/clock/useTakeover";
import { useCountdown } from "@/hooks/useCountdown";
import { useGluStore } from "@/store/gluStore";
import type { ClockFrameApi } from "./types";

/**
 * GLU's per-frame half of ADR 48's seam: the countdown read, and the props the
 * countdown roster takes.
 *
 * ADR 21's takeover lives **here**, moved out of `ClockGallery`, because that
 * is what makes it structurally absent from the ISA bundle rather than merely
 * unreachable — and because it must read the same `useCountdown` instance the
 * clocks do, or the flood and the digits can disagree by a frame.
 */
export function useClockFrame(): ClockFrameApi {
  const runId = useGluStore((s) => s.runId);
  const { remainingMs, seconds, totalMs, status } = useCountdown();
  const takeover = useTakeover(status, seconds, runId);

  return {
    status,
    takeoverPhase: takeover.phase,
    takeoverCovered: takeover.covered,
    onTakeoverPress: takeover.onOverlayPress,
    renderClock: (clockId, session, showSession): ReactNode => {
      const Clock = resolveClock(clockId).component;
      return (
        <Clock
          // Milliseconds, so the geometry moves every frame; the takeover
          // still reads the ceiling-rounded second the digits show (ADR 21).
          remainingMs={remainingMs}
          totalMs={totalMs}
          session={session}
          showSession={showSession}
          state={status}
        />
      );
    },
    renderTakeoverOverlay: (originRef: RefObject<HTMLDivElement | null>): ReactNode => (
      <TakeoverOverlay
        phase={takeover.phase}
        reducedMotion={takeover.reducedMotion}
        originRef={originRef}
        onPress={takeover.onOverlayPress}
      />
    ),
  };
}
