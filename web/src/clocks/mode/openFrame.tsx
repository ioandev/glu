"use client";

import type { ReactNode } from "react";
import { resolveOpenClock } from "../open/registry";
import { useStopwatch } from "@/hooks/useStopwatch";
import type { ClockFrameApi } from "./types";

/**
 * ISA's per-frame half of ADR 48's seam: the count-up read, and the props the
 * open roster takes.
 *
 * There is no takeover here, and not because it is switched off — ADR 21 is a
 * statement about time left, and this app has none. The three takeover fields
 * answer "never covered", which is what keeps `ClockGallery` from growing a
 * second structure for the second mode. Nothing in this file imports the
 * overlay, so none of it reaches the ISA bundle.
 */
export function useClockFrame(): ClockFrameApi {
  const { elapsedMs, status } = useStopwatch();

  return {
    status,
    takeoverPhase: "off",
    takeoverCovered: false,
    onTakeoverPress: () => {},
    renderClock: (clockId, session, showSession): ReactNode => {
      const Clock = resolveOpenClock(clockId).component;
      return (
        <Clock elapsedMs={elapsedMs} session={session} showSession={showSession} state={status} />
      );
    },
    renderTakeoverOverlay: () => null,
  };
}
