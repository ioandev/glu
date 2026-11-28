"use client";

import { useEffect, useState } from "react";
import { accumulatedRanMs, useGluStore } from "@/store/gluStore";
import { BACKGROUND_TICK_MS } from "./useCountdown";

export interface Stopwatch {
  status: ReturnType<typeof useGluStore.getState>["status"];
  /** Milliseconds run so far, recomputed from `runningSince` — never counted up. */
  elapsedMs: number;
}

/**
 * ISA's tick (ADR 48) — `useCountdown`'s mirror, and deliberately built the
 * same way: rAF for the display rate, a one-second interval as the hidden-tab
 * floor, a `visibilitychange` re-sync, and every callback recomputing from the
 * clock so a dropped frame costs smoothness and never accuracy. The value
 * never goes back into the store, which is what keeps localStorage writes on
 * transitions only (ADR 02).
 *
 * Two things are missing on purpose. There is **no self-transition**: nothing
 * expires, so the loop only paints. And there is no `total` — the fraction a
 * countdown hands its designs does not exist here, which is the whole reason
 * the open roster has its own props (ADR 47).
 *
 * The background interval keeps its job even without a transition to land: it
 * is what re-syncs the digits after a hidden tab, where rAF is frozen and the
 * run has been accumulating the entire time.
 */
export function useStopwatch(): Stopwatch {
  const status = useGluStore((s) => s.status);
  const ranMs = useGluStore((s) => s.ranMs);
  const runningSince = useGluStore((s) => s.runningSince);

  const read = () => accumulatedRanMs(useGluStore.getState(), Date.now());

  const [elapsedMs, setElapsedMs] = useState(read);

  // A transition has to land in the *same* commit that carries it — the same
  // "adjust state during render" pattern `useCountdown` documents. Here it is
  // what makes ± and Stop repaint instantly rather than one frame late.
  const [carried, setCarried] = useState({ status, ranMs, runningSince });
  if (
    carried.status !== status ||
    carried.ranMs !== ranMs ||
    carried.runningSince !== runningSince
  ) {
    setCarried({ status, ranMs, runningSince });
    setElapsedMs(read());
  }

  useEffect(() => {
    const paint = () => setElapsedMs(read());

    paint();
    if (status !== "running") return;

    let frame = window.requestAnimationFrame(function loop() {
      paint();
      frame = window.requestAnimationFrame(loop);
    });
    const id = window.setInterval(paint, BACKGROUND_TICK_MS);
    const onVisible = () => paint();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // `read` is re-created every render and reads the store imperatively; the
    // three values below are the transitions worth re-arming the loop on.
  }, [status, ranMs, runningSince]);

  return { status, elapsedMs };
}
