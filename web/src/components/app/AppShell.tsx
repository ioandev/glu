"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { ClockGallery } from "@/components/clock/ClockGallery";
import { EnvironmentToggles } from "@/components/environment/EnvironmentToggles";
import { HeaderDrawer } from "@/components/chrome/HeaderDrawer";
import { ScrollHint } from "@/components/chrome/ScrollHint";
import { SwipeHint } from "@/components/chrome/SwipeHint";
import { PresetRow } from "@/components/timer/PresetRow";
import { TodoistPanel } from "@/components/todoist/TodoistPanel";
import { useHydrated } from "@/hooks/useHydrated";
import { useTimerHotkeys } from "@/hooks/useTimerHotkeys";
import { useWakeLock } from "@/hooks/useWakeLock";
import { IS_OPEN_TIMER } from "@/lib/appMode";
import { useGluStore } from "@/store/gluStore";
import { useTodoistAuth } from "@/store/todoistAuth";
import { CountdownAlerts } from "./CountdownAlerts";
import { NotificationWorker } from "./NotificationWorker";
import { TimerPanel } from "./TimerPanel";
import classes from "./AppShell.module.css";

export function AppShell() {
  // Gate the timer on hydration so the sub-100 ms defaults→persisted swap never
  // shows the wrong time or the wrong clock (ADR 02, ADR 08).
  const hydrated = useHydrated();
  const t = useTranslations("app");
  useTimerHotkeys();
  // Read-only consumer of timer status: it never transitions the machine (ADR 17).
  const status = useGluStore((s) => s.status);
  useWakeLock(status, {
    always: useGluStore((s) => s.stayAwakeAlways),
    whileRunning: useGluStore((s) => s.stayAwakeWhileRunning),
  });

  // One status fetch for the whole app; every Todoist surface observes the
  // same store from here on (ADR 19).
  const refreshAuth = useTodoistAuth((s) => s.refresh);
  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  return (
    <div className={classes.shell}>
      {/* ADR 48: nothing arrives at a scheduled moment in ISA, so the alert
          stack is GLU's alone — but both apps register the notification-only
          worker (ADR 33), so the install story is the same on either. */}
      {IS_OPEN_TIMER ? <NotificationWorker /> : <CountdownAlerts />}
      <div className={classes.cornerToggle}>
        <HeaderDrawer />
      </div>

      <section className={classes.timerArea} aria-label={t("timerAriaLabel")}>
        {/* DOM order is the phone order — the clock owns the first viewport.
            At/above `sm` the preset row is re-ordered above the clock in CSS. */}
        <div className={classes.clockSlot}>
          {hydrated ? (
            <>
              <ClockGallery />
              <SwipeHint />
              <ScrollHint />
            </>
          ) : null}
        </div>
        {/* ISA has no length to choose (ADR 48). */}
        {IS_OPEN_TIMER ? null : (
          <div className={classes.presets}>{hydrated ? <PresetRow /> : null}</div>
        )}
        <div className={classes.controls}>{hydrated ? <TimerPanel /> : null}</div>
      </section>

      <section className={classes.reservedArea} aria-label={t("todoistAriaLabel")}>
        <TodoistPanel />
      </section>
      <section className={classes.togglesArea} aria-label={t("environmentAriaLabel")}>
        <EnvironmentToggles />
      </section>
    </div>
  );
}
