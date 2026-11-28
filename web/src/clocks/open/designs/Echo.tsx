import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1ac (fourth set) — a ripple every ten seconds, native dark. Five
 * rings staggered two seconds apart share one ten-second cycle, continuous in
 * `elapsedMs` so the water freezes when the timer pauses (ADR 47: the loop is
 * the denominator).
 */
export const echoTheme: ClockTheme = {
  light: {
    background: "#e9f3f7",
    ink: "#102028",
    accent: "#077099",
    onAccent: "#ffffff",
    muted: "#4c6a77",
  },
  dark: {
    background: "#0f1c22",
    ink: "#e6f7fd",
    accent: "#4cc9f0",
    onAccent: "#06222e",
    muted: "#74a7bf",
  },
};

const RIPPLES = 5;
const CYCLE_MS = 10000;
const STAGGER_MS = 2000;

export function Echo({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const ms = Math.max(0, elapsedMs);

  return (
    <ClockFrame theme={echoTheme} accent={accent} state={state}>
      <div className={classes.center}>
        <div style={{ position: "relative", width: "79cqmin", height: "79cqmin" }}>
          {Array.from({ length: RIPPLES }, (_, i) => {
            const age = ((ms + i * STAGGER_MS) % CYCLE_MS) / CYCLE_MS;
            // Card geometry: 30px → 270px across a 270px stage.
            const size = ((30 + age * 240) / 270) * 100;
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: "translate(-50%, -50%)",
                  width: `${size}%`,
                  height: `${size}%`,
                  borderRadius: "50%",
                  border: "0.6cqmin solid var(--clk-accent)",
                  opacity: Math.max(0, 0.9 - age),
                }}
              />
            );
          })}
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "1.2cqmin",
            }}
          >
            <span className={classes.time} style={{ fontSize: "11.8cqmin", fontWeight: 400 }}>
              {p.time}
            </span>
            <span className={classes.label} style={{ letterSpacing: "0.4em" }}>
              {stateLabel(state, "openEchoLabel")}
            </span>
          </div>
        </div>
      </div>
    </ClockFrame>
  );
}
