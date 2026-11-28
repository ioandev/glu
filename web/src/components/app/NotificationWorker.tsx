"use client";

import { useEffect } from "react";
import { registerAlertWorker } from "@/hooks/useSessionAlerts";

/**
 * ISA's service worker registration (ADR 48, owner decision): the same
 * notification-only worker GLU registers, at ISA's own `/isa/` scope, with no
 * alert stack behind it.
 *
 * ADR 33's law is restated, not weakened — `sw.js` handles `install` and
 * `notificationclick` and **nothing else**, and both e2e suites assert its
 * source contains no fetch handler. Registering it here keeps the two apps'
 * install stories identical and leaves the door open for a future
 * notification without a second registration path to invent.
 */
export function NotificationWorker() {
  useEffect(() => {
    registerAlertWorker();
  }, []);
  return null;
}
