"use client";

import { Stack } from "@mantine/core";
import { AdjustRow } from "@/components/timer/AdjustRow";
import { SessionStrip } from "@/components/timer/SessionStrip";
import { TransportControls } from "@/components/timer/TransportControls";
import { IS_OPEN_TIMER } from "@/lib/appMode";
import { useGluStore } from "@/store/gluStore";

/**
 * Everything in the timer half except the clock itself — ADR 08 gives the clock
 * its own slot so it can own the first viewport below `sm`.
 */
export function TimerPanel() {
  const status = useGluStore((s) => s.status);
  // ADR 48: in ISA ± corrects the elapsed time of a run in flight, so at idle
  // there is nothing for it to correct. ADR 37's law is that a control nobody
  // can use is no control at all — not a disabled one.
  const showAdjust = IS_OPEN_TIMER ? status === "running" || status === "paused" : true;

  return (
    <Stack gap="lg" align="center" justify="center" w="100%" maw={560}>
      <TransportControls />
      {showAdjust ? <AdjustRow /> : null}
      <SessionStrip />
    </Stack>
  );
}
