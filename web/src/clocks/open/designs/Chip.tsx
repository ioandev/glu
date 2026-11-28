import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1m (fourth set) — a minimal live pill: dot + elapsed, native light.
 * The dot blinks on the second's parity (the card's `s % 2`), so a paused
 * timer freezes it for free. The card renders no words at all; the shared
 * state label sits under the pill so paused and done still read (the keyless
 * `stateLabel(state)` route).
 */
export const chipTheme: ClockTheme = {
  light: {
    background: "#f2f1ef",
    ink: "#1c1b19",
    accent: "#22c55e",
    onAccent: "#ffffff",
    muted: "#6d675e",
  },
  dark: {
    background: "#131612",
    ink: "#e8e6df",
    accent: "#34d178",
    onAccent: "#232a24",
    muted: "#96938a",
  },
};

export function Chip({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const live = p.elapsedSeconds % 2 === 0;

  return (
    <ClockFrame theme={chipTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "5cqmin" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "3.5cqmin",
            padding: "4.5cqmin 8cqmin",
            borderRadius: "999px",
            background: "var(--clk-on-accent)",
            boxShadow:
              "0 0.6cqmin 1.8cqmin color-mix(in srgb, var(--clk-ink) 8%, transparent), 0 3.5cqmin 9cqmin color-mix(in srgb, var(--clk-ink) 8%, transparent)",
          }}
        >
          <span
            style={{
              width: "3cqmin",
              height: "3cqmin",
              borderRadius: "50%",
              background: "var(--clk-accent)",
              opacity: live ? 1 : 0.25,
            }}
          />
          <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "8.5cqmin" }}>
            {p.time}
          </span>
        </div>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
