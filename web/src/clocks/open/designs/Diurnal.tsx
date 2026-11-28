import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1p (fourth set) — a sky drifting through the hour, native dark.
 * The card sweeps two HSL hues over `(s % 3600) / 3600`; hardcoded hsl() in
 * markup is off the table, so the drift is re-expressed as `color-mix`
 * percentages over the tokens riding `hourFraction`: dusk blue (bg) gives way
 * to rose (muted) up top while sunset (accent) drains from below. The sheet's
 * mid-lightness sky oranges are darkened so the white ink clears 4.5:1
 * everywhere on the gradient; the labels take the ink inline because the
 * muted token *is* a sky colour here.
 */
export const diurnalTheme: ClockTheme = {
  light: {
    background: "#d9e6f2",
    ink: "#1f3550",
    accent: "#ecc189",
    onAccent: "#1f3550",
    muted: "#e3b7c9",
  },
  dark: {
    background: "#24466b",
    ink: "#ffffff",
    accent: "#b35a2e",
    onAccent: "#ffffff",
    muted: "#b25668",
  },
};

export function Diurnal({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const top = (p.hourFraction * 100).toFixed(1);
  const bottom = ((1 - p.hourFraction) * 100).toFixed(1);

  return (
    <ClockFrame theme={diurnalTheme} accent={accent} state={state}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(color-mix(in srgb, var(--clk-muted) ${top}%, var(--clk-bg)), color-mix(in srgb, var(--clk-accent) ${bottom}%, var(--clk-bg)))`,
        }}
      />
      <div className={classes.center} style={{ position: "relative", gap: "2.5cqmin" }}>
        <span
          className={classes.time}
          style={{
            fontSize: "16cqmin",
            textShadow: "0 0.3cqmin 2.5cqmin color-mix(in srgb, var(--clk-bg) 55%, transparent)",
          }}
        >
          {p.time}
        </span>
        <span className={classes.label} style={{ color: "var(--clk-ink)" }}>
          {stateLabel(state, "openDiurnalLabel")}
        </span>
        {showSession && (
          <span
            className={classes.label}
            data-testid="clock-session"
            style={{ color: "var(--clk-ink)" }}
          >
            {sessionLabel(session)}
          </span>
        )}
      </div>
    </ClockFrame>
  );
}
