import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1n (fourth set) — a circle inflating on an 8 s cycle, native light.
 * The loop is the denominator (ADR 47): the size rides a sine over
 * `(elapsedSeconds % 8) + secondFraction`, so pausing freezes the lung
 * mid-breath and no CSS timeline exists beside the real clock. The in/out
 * word flips on the card's own `s % 8 < 4` rule while running; the other
 * states fall back to the shared label. The sheet's pale caption grey is
 * darkened to clear 4.5:1 (ADR 45's precedent).
 */
export const breathTheme: ClockTheme = {
  light: {
    background: "#e9eef2",
    ink: "#2c4562",
    accent: "#5883b5",
    onAccent: "#ffffff",
    muted: "#4f6a84",
  },
  dark: {
    background: "#0f1620",
    ink: "#dce8f5",
    accent: "#6fa3d8",
    onAccent: "#0a1421",
    muted: "#92abc6",
  },
};

export function Breath({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const phase = ((p.elapsedSeconds % 8) + p.secondFraction) / 8;
  const size = ((150 + Math.sin(phase * 2 * Math.PI) * 55) / 220) * 66;
  const inhale = p.elapsedSeconds % 8 < 4;

  return (
    <ClockFrame theme={breathTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7cqmin" }}>
        <div
          style={{
            width: "66cqmin",
            height: "66cqmin",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              width: `${size.toFixed(2)}cqmin`,
              height: `${size.toFixed(2)}cqmin`,
              borderRadius: "50%",
              background:
                "radial-gradient(circle at 40% 35%, color-mix(in srgb, var(--clk-accent) 40%, var(--clk-bg)), var(--clk-accent))",
            }}
          />
        </div>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5cqmin" }}
        >
          <span className={classes.time} style={{ fontSize: "10cqmin", fontWeight: 500 }}>
            {p.time}
          </span>
          <span className={classes.label}>
            {state === "running" ? t(inhale ? "openBreathIn" : "openBreathOut") : stateLabel(state)}
          </span>
        </div>
      </div>
    </ClockFrame>
  );
}
