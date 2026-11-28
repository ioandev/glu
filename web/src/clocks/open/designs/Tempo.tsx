import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1q (fourth set) — a metronome counting beats, native light. The
 * sheet's pendulum maths (`sin((s % 2) * π) * 24`) is zero at every whole
 * second — a driver bug the range slider hid — so the swing here is the
 * intended full period: a sine over `(elapsedSeconds % 2) + secondFraction`,
 * one tick-tock every two seconds, frozen mid-arc when paused. The beat
 * counter is the elapsed-seconds total (the card's rule), grouped by ICU.
 * The sheet's beat-label grey is darkened to clear 4.5:1.
 */
export const tempoTheme: ClockTheme = {
  light: {
    background: "#fbf8f1",
    ink: "#2f2a22",
    accent: "#c96f4a",
    onAccent: "#ffffff",
    muted: "#7c6b53",
  },
  dark: {
    background: "#1b1712",
    ink: "#efe7d8",
    accent: "#e08a5e",
    onAccent: "#2a1508",
    muted: "#a49780",
  },
};

export function Tempo({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const swing = ((p.elapsedSeconds % 2) + p.secondFraction) / 2;
  const deg = (Math.sin(swing * 2 * Math.PI) * 24).toFixed(2);

  return (
    <ClockFrame theme={tempoTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ alignItems: "center", justifyContent: "space-between" }}>
        <span className={classes.label}>
          {state === "running" ? t("openTempoBeat", { beats: p.elapsedSeconds }) : stateLabel(state)}
        </span>
        <div style={{ width: "58cqmin", height: "61cqmin" }}>
          <svg viewBox="0 0 200 210" className={classes.svg}>
            <path
              d="M100 190 L60 20 L140 20 Z"
              fill="none"
              stroke="color-mix(in srgb, var(--clk-muted) 40%, var(--clk-bg))"
              strokeWidth="3"
            />
            <g transform={`rotate(${deg} 100 190)`}>
              <line
                x1="100"
                y1="190"
                x2="100"
                y2="30"
                stroke="var(--clk-ink)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="100" cy="70" r="12" fill="var(--clk-accent)" />
            </g>
            <circle cx="100" cy="190" r="7" fill="var(--clk-ink)" />
          </svg>
        </div>
        <span className={classes.time} style={{ fontSize: "10cqmin", fontWeight: 700 }}>
          {p.time}
        </span>
      </div>
    </ClockFrame>
  );
}
