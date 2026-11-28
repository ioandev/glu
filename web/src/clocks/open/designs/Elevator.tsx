import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1z (fourth set) — a floor per minute, no roof. The card is drawn
 * dark. The display panel is painted `--clk-on-accent` so the accent digits
 * sit on it at full contrast in both schemes; the floor number is `p.minutes`
 * itself — total whole minutes, uncapped, because that is the whole idea.
 */
export const elevatorTheme: ClockTheme = {
  light: {
    background: "#f4ede1",
    ink: "#342a1c",
    accent: "#8a5200",
    onAccent: "#ffffff",
    muted: "#6d5f4b",
  },
  dark: {
    background: "#26221e",
    ink: "#cfc4b4",
    accent: "#ffb03a",
    onAccent: "#171310",
    muted: "#a3927b",
  },
};

export function Elevator({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={elevatorTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7.6cqmin" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5.3cqmin",
            padding: "6.5cqmin 11.8cqmin",
            borderRadius: "4cqmin",
            background: "var(--clk-on-accent)",
            border: "0.3cqmin solid color-mix(in srgb, var(--clk-muted) 45%, transparent)",
          }}
        >
          <span style={{ fontSize: "7cqmin", color: "var(--clk-accent)" }}>▲</span>
          <span
            className={`${classes.time} ${open.mono}`}
            style={{
              fontSize: "19cqmin",
              color: "var(--clk-accent)",
              textShadow: "0 0 4cqmin color-mix(in srgb, var(--clk-accent) 60%, transparent)",
            }}
          >
            {p.minutes}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1.2cqmin",
          }}
        >
          <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "6.5cqmin" }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openElevatorLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
