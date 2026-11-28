import type { CSSProperties } from "react";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1r (fourth set) — blades that keep turning, native light. The card's
 * `(s * 30) % 360` becomes a continuous 30°-per-second rotation off
 * `(elapsedSeconds % 12) + secondFraction`, so the rotor sweeps every frame
 * and freezes when paused — no CSS timeline beside the real clock (ADR 47).
 * The four blades keep the sheet's per-blade opacities; the sheet's pale
 * label teal is darkened to clear 4.5:1.
 */
export const rotorTheme: ClockTheme = {
  light: {
    background: "#eaf3f3",
    ink: "#0d4f4f",
    accent: "#17a2a2",
    onAccent: "#ffffff",
    muted: "#3f7676",
  },
  dark: {
    background: "#0c1616",
    ink: "#d9eeee",
    accent: "#2cc5c5",
    onAccent: "#043030",
    muted: "#6fb0b0",
  },
};

const blade: CSSProperties = {
  position: "absolute",
  borderRadius: "4cqmin",
  background: "var(--clk-accent)",
};

export function Rotor({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const deg = (((p.elapsedSeconds % 12) + p.secondFraction) * 30).toFixed(2);

  return (
    <ClockFrame theme={rotorTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7cqmin" }}>
        <div
          style={{
            position: "relative",
            width: "58cqmin",
            height: "58cqmin",
            transform: `rotate(${deg}deg)`,
          }}
        >
          <span
            style={{ ...blade, left: "calc(50% - 4cqmin)", top: 0, width: "8cqmin", height: "26.5cqmin" }}
          />
          <span
            style={{
              ...blade,
              left: "calc(50% - 4cqmin)",
              bottom: 0,
              width: "8cqmin",
              height: "26.5cqmin",
              opacity: 0.75,
            }}
          />
          <span
            style={{
              ...blade,
              top: "calc(50% - 4cqmin)",
              left: 0,
              height: "8cqmin",
              width: "26.5cqmin",
              opacity: 0.55,
            }}
          />
          <span
            style={{
              ...blade,
              top: "calc(50% - 4cqmin)",
              right: 0,
              height: "8cqmin",
              width: "26.5cqmin",
              opacity: 0.9,
            }}
          />
          <span
            style={{
              position: "absolute",
              left: "calc(50% - 3cqmin)",
              top: "calc(50% - 3cqmin)",
              width: "6cqmin",
              height: "6cqmin",
              borderRadius: "50%",
              background: "var(--clk-ink)",
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3cqmin" }}>
          <span className={classes.time} style={{ fontSize: "11cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openRotorLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
