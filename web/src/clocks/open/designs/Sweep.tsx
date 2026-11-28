import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1a (fourth set) — a stopwatch ring whose hand laps every minute,
 * native light. The loop is the denominator (ADR 47): the arc closes over
 * `minuteFraction` and starts again, because there is no total to close over.
 */
export const sweepTheme: ClockTheme = {
  light: {
    background: "#faf7f2",
    ink: "#20241f",
    accent: "#2f7d5c",
    onAccent: "#ffffff",
    muted: "#5f6e59",
  },
  dark: {
    background: "#101613",
    ink: "#e8efe6",
    accent: "#4ccf92",
    onAccent: "#062015",
    muted: "#7e937e",
  },
};

export function Sweep({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={sweepTheme} accent={accent} state={state}>
      <div className={classes.center}>
        <div style={{ position: "relative", width: "72cqmin", height: "72cqmin" }}>
          <svg
            viewBox="0 0 250 250"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          >
            <circle
              cx="125"
              cy="125"
              r="110"
              fill="none"
              stroke="var(--clk-muted)"
              opacity="0.28"
              strokeWidth="8"
            />
            <circle
              cx="125"
              cy="125"
              r="110"
              fill="none"
              stroke="var(--clk-accent)"
              strokeWidth="8"
              strokeLinecap="round"
              pathLength={60}
              strokeDasharray={`${p.minuteFraction * 60} 60`}
              transform="rotate(-90 125 125)"
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "2cqmin",
            }}
          >
            <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "13cqmin" }}>
              {p.time}
            </span>
            <span className={classes.label}>{stateLabel(state, "openSweepLabel")}</span>
          </div>
        </div>
        {showSession && (
          <span className={classes.label} data-testid="clock-session">
            {sessionLabel(session)}
          </span>
        )}
      </div>
    </ClockFrame>
  );
}
