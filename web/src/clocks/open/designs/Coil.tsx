import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1af (fourth set) — a spiral winding over five minutes, then rewound,
 * native light. The 5-minute cycle is the denominator the design brings with
 * it (ADR 47); WIND counts how many windings the run has started.
 */
export const coilTheme: ClockTheme = {
  light: {
    background: "#fbf6ef",
    ink: "#4a3527",
    accent: "#c96f4a",
    onAccent: "#ffffff",
    muted: "#7b6549",
  },
  dark: {
    background: "#221610",
    ink: "#f4e8dc",
    accent: "#e0855c",
    onAccent: "#33150a",
    muted: "#b39a83",
  },
};

const WIND_MS = 5 * 60 * 1000;
const WIND_SECONDS = 5 * 60;
const SPIRAL =
  "M125 125 a12 12 0 0 1 0 24 a18 18 0 0 1 0 -36 a24 24 0 0 1 0 48 " +
  "a30 30 0 0 1 0 -60 a36 36 0 0 1 0 72 a42 42 0 0 1 0 -84 " +
  "a48 48 0 0 1 0 96 a54 54 0 0 1 0 -108";

export function Coil({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  // Continuous within the five-minute cycle so the coil winds every frame; the
  // wind number is discrete and unbounded — it is only ever a numeral.
  const windFraction = (Math.max(0, elapsedMs) % WIND_MS) / WIND_MS;
  const wind = Math.floor(p.elapsedSeconds / WIND_SECONDS) + 1;

  return (
    <ClockFrame theme={coilTheme} accent={accent} state={state}>
      <div className={classes.center}>
        <svg viewBox="0 0 250 250" style={{ width: "62cqmin", height: "62cqmin" }}>
          <path
            d={SPIRAL}
            fill="none"
            stroke="var(--clk-muted)"
            opacity="0.3"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d={SPIRAL}
            fill="none"
            stroke="var(--clk-accent)"
            strokeWidth="9"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - windFraction * 100}
          />
        </svg>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "10cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>{t("openCoilWind", { cycle: wind })}</span>
        </div>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
