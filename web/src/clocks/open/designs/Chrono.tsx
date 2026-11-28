import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1b (fourth set) — two hands on a bare dial, native dark. The seconds
 * hand laps the dial every minute (`minuteFraction`), the minutes hand creeps
 * around once an hour (`hourFraction`) — both continuous, so a paused run
 * freezes mid-sweep (ADR 47).
 */
export const chronoTheme: ClockTheme = {
  light: {
    background: "#f4f2ee",
    ink: "#1d1e22",
    accent: "#cf4526",
    onAccent: "#ffffff",
    muted: "#5e6270",
  },
  dark: {
    background: "#15161a",
    ink: "#f2f3f0",
    accent: "#e4593a",
    onAccent: "#ffffff",
    muted: "#8f93a3",
  },
};

export function Chrono({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const secDeg = p.minuteFraction * 360 + 180;
  const minDeg = p.hourFraction * 360 + 180;

  return (
    <ClockFrame theme={chronoTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7.5cqmin" }}>
        <div style={{ position: "relative", width: "66cqmin", height: "66cqmin" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "0.6cqmin solid var(--clk-muted)",
              opacity: 0.5,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: "calc(50% - 0.6cqmin)",
              top: "50%",
              width: "1.2cqmin",
              height: "28cqmin",
              borderRadius: "0.6cqmin",
              background: "var(--clk-accent)",
              transformOrigin: "50% 0",
              transform: `rotate(${secDeg}deg)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: "calc(50% - 0.6cqmin)",
              top: "50%",
              width: "1.2cqmin",
              height: "19cqmin",
              borderRadius: "0.6cqmin",
              background: "var(--clk-ink)",
              transformOrigin: "50% 0",
              transform: `rotate(${minDeg}deg)`,
            }}
          />
          <span
            style={{
              position: "absolute",
              left: "calc(50% - 1.5cqmin)",
              top: "calc(50% - 1.5cqmin)",
              width: "3cqmin",
              height: "3cqmin",
              borderRadius: "50%",
              background: "var(--clk-ink)",
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "8cqmin" }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openChronoLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
