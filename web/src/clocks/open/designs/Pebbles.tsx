import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1f (fourth set) — a pebble gathered per minute, native light. The
 * pile caps at the card's own 60 pebbles; the numeral and the small elapsed
 * readout stay uncapped, so the artwork bounds itself while the digits keep
 * counting. The card's four pebble greens become one accent at four opacities.
 */
export const pebblesTheme: ClockTheme = {
  light: {
    background: "#eef1ee",
    ink: "#333d36",
    accent: "#4c5c50",
    onAccent: "#ffffff",
    muted: "#5a6a5e",
  },
  dark: {
    background: "#131714",
    ink: "#dfe7e0",
    accent: "#85a08c",
    onAccent: "#10140f",
    muted: "#90a396",
  },
};

const PEBBLE_OPACITY = [1, 0.72, 0.5, 0.85];

export function Pebbles({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const count = unitsElapsed(p.elapsedSeconds, 60, 60);

  return (
    <ClockFrame theme={pebblesTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "flex-end", gap: "7.5cqmin" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap-reverse",
            gap: "2.4cqmin",
            alignContent: "flex-start",
          }}
        >
          {Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              style={{
                width: "7.6cqmin",
                height: "6.5cqmin",
                borderRadius: "50% 50% 46% 54%",
                background: "var(--clk-accent)",
                opacity: PEBBLE_OPACITY[i % PEBBLE_OPACITY.length],
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "11cqmin", fontWeight: 700 }}>
            {p.minutes}
          </span>
          <span className={classes.label}>{stateLabel(state, "openPebblesLabel")}</span>
          <span
            className={open.mono}
            style={{ fontSize: "3.5cqmin", color: "var(--clk-muted)", marginLeft: "auto" }}
          >
            {p.time}
          </span>
          {showSession && (
            <span className={classes.label} data-testid="clock-session">
              {sessionLabel(session)}
            </span>
          )}
        </div>
      </div>
    </ClockFrame>
  );
}
