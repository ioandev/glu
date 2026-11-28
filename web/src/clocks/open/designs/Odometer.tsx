import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1d (fourth set) — the total elapsed seconds on odometer drums, native
 * dark. The tray is the accent surface, the drum faces are the card background,
 * and all but the last three digits ride the muted slot, exactly the card's
 * dimmed leading positions. Past 999 999 s the row simply grows a drum — the
 * pad-to-six is a floor, not a cap.
 */
export const odometerTheme: ClockTheme = {
  light: {
    background: "#efeae1",
    ink: "#262019",
    accent: "#2b2620",
    onAccent: "#f0ead9",
    muted: "#6b6355",
  },
  dark: {
    background: "#1e1c1a",
    ink: "#f0ead9",
    accent: "#0d0c0b",
    onAccent: "#f0ead9",
    muted: "#a1988a",
  },
};

export function Odometer({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const digits = String(p.elapsedSeconds).padStart(6, "0").split("");

  return (
    <ClockFrame theme={odometerTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7.5cqmin" }}>
        <div
          style={{
            display: "flex",
            gap: "1.5cqmin",
            padding: "4cqmin 4.5cqmin",
            borderRadius: "4cqmin",
            background: "var(--clk-accent)",
          }}
        >
          {digits.map((d, i) => (
            <span
              key={i}
              className={`${classes.time} ${open.mono}`}
              style={{
                width: "12.5cqmin",
                height: "20cqmin",
                borderRadius: "1.8cqmin",
                background: "var(--clk-bg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "11cqmin",
                color: i < digits.length - 3 ? "var(--clk-muted)" : "var(--clk-ink)",
              }}
            >
              {d}
            </span>
          ))}
        </div>
        <span className={classes.label} style={{ letterSpacing: "0.36em" }}>
          {stateLabel(state, "openOdometerLabel")}
        </span>
      </div>
    </ClockFrame>
  );
}
