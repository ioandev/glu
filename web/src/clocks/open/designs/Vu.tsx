import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import { hash01 } from "../../designs/noise";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1ak (fourth set) — a VU meter whose needle jumps to a new deterministic
 * level each second (noise.ts's hash, never randomness). The mockup sheet is
 * warm cream, so that palette is the light scheme; the dark scheme is the same
 * meter on a black amplifier faceplate. The meter face is `--clk-on-accent`.
 */
export const vuTheme: ClockTheme = {
  light: {
    background: "#f4ead8",
    ink: "#2b2620",
    accent: "#c0392b",
    onAccent: "#fdf7ea",
    muted: "#7a6844",
  },
  dark: {
    background: "#131009",
    ink: "#f2e7cf",
    accent: "#e05545",
    onAccent: "#262017",
    muted: "#b3a184",
  },
};

export function Vu({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const needle = -52 + hash01(p.elapsedSeconds, 9) * 104;

  return (
    <ClockFrame theme={vuTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "5cqmin" }}>
        <div
          style={{
            position: "relative",
            width: "74cqmin",
            height: "44cqmin",
            borderRadius: "4.5cqmin",
            background: "var(--clk-on-accent)",
            boxShadow: "inset 0 0.6cqmin 2.4cqmin color-mix(in srgb, var(--clk-ink) 12%, transparent)",
            overflow: "hidden",
          }}
        >
          <svg
            viewBox="0 0 250 150"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          >
            <path
              d="M40 130 A95 95 0 0 1 210 130"
              fill="none"
              stroke="var(--clk-muted)"
              opacity="0.5"
              strokeWidth="3"
            />
            <path
              d="M172 61 A95 95 0 0 1 210 130"
              fill="none"
              stroke="var(--clk-accent)"
              strokeWidth="5"
            />
            <line
              x1="125"
              y1="135"
              x2="125"
              y2="45"
              stroke="var(--clk-ink)"
              strokeWidth="3"
              strokeLinecap="round"
              transform={`rotate(${needle} 125 135)`}
            />
          </svg>
          <span
            className={classes.label}
            style={{ position: "absolute", left: "4cqmin", top: "3cqmin" }}
          >
            {t("openVuFocusLevel")}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "10cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openVuLabel")}</span>
        </div>
        {showSession && (
          <span className={classes.label} data-testid="clock-session">
            {sessionLabel(session)}
          </span>
        )}
      </div>
    </ClockFrame>
  );
}
