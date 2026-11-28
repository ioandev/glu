import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import { hash01 } from "../../designs/noise";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1j (fourth set) — a rolling window of the last minute, native dark.
 * Bar heights come from the shared deterministic hash keyed by bar index plus
 * the elapsed second (the card's own formula), so the window scrolls once a
 * second, is identical on every render, and freezes when paused. The last six
 * bars are the live edge, in accent.
 */
export const waveformTheme: ClockTheme = {
  light: {
    background: "#f7f1e8",
    ink: "#29211a",
    accent: "#c56a1e",
    onAccent: "#ffffff",
    muted: "#6e5b49",
  },
  dark: {
    background: "#171412",
    ink: "#f3e9dd",
    accent: "#f0a05a",
    onAccent: "#33200d",
    muted: "#98816d",
  },
};

const BARS = 40;

export function Waveform({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={waveformTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "7cqmin" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.9cqmin", height: "32cqmin" }}>
          {Array.from({ length: BARS }, (_, i) => {
            const live = i >= BARS - 6;
            return (
              <span
                key={i}
                style={{
                  flex: 1,
                  borderRadius: "0.6cqmin",
                  background: live ? "var(--clk-accent)" : "var(--clk-muted)",
                  opacity: live ? 1 : 0.5,
                  height: `${Math.round(14 + hash01(i + p.elapsedSeconds, 7) * 86)}%`,
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "9.5cqmin" }}>
            ● {p.time}
          </span>
          <div style={{ display: "flex", alignItems: "baseline", gap: "3cqmin" }}>
            <span className={classes.label}>{stateLabel(state, "openWaveformLabel")}</span>
            {showSession && (
              <span className={classes.label} data-testid="clock-session">
                {sessionLabel(session)}
              </span>
            )}
          </div>
        </div>
      </div>
    </ClockFrame>
  );
}
