import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1i (fourth set) — a heartbeat that beats each second, native dark.
 * The card snaps between two sizes; here the beat is a cubic decay of
 * `secondFraction` — a thump at every second boundary that relaxes through the
 * second, and freezes when paused (no CSS animation, ADR 47). `onAccent` is
 * repurposed as the gradient's inner glow; no text ever sits on the accent.
 */
export const pulseTheme: ClockTheme = {
  light: {
    background: "#fdf1f5",
    ink: "#3a0f1e",
    accent: "#c2255c",
    onAccent: "#ffa8c2",
    muted: "#96455e",
  },
  dark: {
    background: "#160d12",
    ink: "#ffe3ec",
    accent: "#d6336c",
    onAccent: "#ff7ea3",
    muted: "#b3798f",
  },
};

export function Pulse({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const beat = (1 - p.secondFraction) ** 3;
  const size = 34.7 + 9.5 * beat;

  return (
    <ClockFrame theme={pulseTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "8.5cqmin" }}>
        <div
          style={{
            width: "50cqmin",
            height: "50cqmin",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              width: `${size}cqmin`,
              height: `${size}cqmin`,
              borderRadius: "50%",
              background: "radial-gradient(circle at 40% 35%, var(--clk-on-accent), var(--clk-accent))",
              boxShadow: "0 0 13cqmin var(--clk-accent)",
            }}
          />
        </div>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5cqmin" }}
        >
          <span className={classes.time} style={{ fontSize: "12cqmin", fontWeight: 500 }}>
            {p.time}
          </span>
          <span className={classes.label} style={{ letterSpacing: "0.36em" }}>
            {t("openPulseBeats", { count: p.elapsedSeconds })}
          </span>
          <span className={classes.label}>{stateLabel(state)}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
