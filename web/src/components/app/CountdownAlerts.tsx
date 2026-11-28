"use client";

import { useSessionAlerts } from "@/hooks/useSessionAlerts";
import { useGluStore } from "@/store/gluStore";

/**
 * GLU's session-end alerts (ADRs 18/33/40/41), lifted out of `AppShell` so ISA
 * can decline them (ADR 48).
 *
 * A component rather than a conditional hook call, because hooks cannot be
 * conditional — and because a component is what lets the ISA build drop the
 * whole alert stack (sound library, permission budget, notification worker
 * registration) instead of mounting it and never firing it. Nothing arrives at
 * a scheduled moment in an open-ended timer, so there is nothing here to fire.
 */
export function CountdownAlerts() {
  const status = useGluStore((s) => s.status);
  const total = useGluStore((s) => s.total);
  useSessionAlerts(status, total);
  return null;
}
