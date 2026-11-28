import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1al (fourth set) — a bare colon pulsing between the digits, drawn dark
 * on the sheet. The minutes are total whole minutes (the mockup wrapped at the
 * hour; the digits must not lie — ADR 47), the colon dips every other second.
 */
export const blinkTheme: ClockTheme = {
  light: {
    background: "#f5f5f1",
    ink: "#161613",
    accent: "#8a6d1f",
    onAccent: "#ffffff",
    muted: "#64645e",
  },
  dark: {
    background: "#101010",
    ink: "#f5f5f0",
    accent: "#d9b25f",
    onAccent: "#201803",
    muted: "#94948c",
  },
};

export function Blink({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={blinkTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "4cqmin" }}>
        <div style={{ display: "flex", alignItems: "baseline" }}>
          <span
            className={classes.time}
            style={{ fontSize: "24cqmin", fontWeight: 300, letterSpacing: "-0.02em" }}
          >
            {p.minutes}
          </span>
          <span
            className={classes.time}
            style={{
              fontSize: "24cqmin",
              fontWeight: 300,
              opacity: p.elapsedSeconds % 2 === 0 ? 1 : 0.25,
            }}
          >
            :
          </span>
          <span
            className={classes.time}
            style={{
              fontSize: "24cqmin",
              fontWeight: 300,
              letterSpacing: "-0.02em",
              color: "var(--clk-muted)",
            }}
          >
            {p.seconds}
          </span>
        </div>
        <span className={classes.label} style={{ letterSpacing: "0.6em" }}>
          {stateLabel(state, "openBlinkLabel")}
        </span>
      </div>
    </ClockFrame>
  );
}
