import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import { hash01 } from "../../designs/noise";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1ag (fourth set) — a star placed per minute, native dark. The scatter
 * uses `noise.ts`'s hash (ADR 45's rule) so the sky is the same sky on every
 * render; the drawn field caps at sixty stars while the caption keeps counting.
 */
export const constellationTheme: ClockTheme = {
  light: {
    background: "#eef1fa",
    ink: "#1a2140",
    accent: "#3a4fc0",
    onAccent: "#ffffff",
    muted: "#525d85",
  },
  dark: {
    background: "#0a0d1c",
    ink: "#e8ecff",
    accent: "#9db1ff",
    onAccent: "#0a0d1c",
    muted: "#7d88b0",
  },
};

const MAX_STARS = 60;

export function Constellation({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const stars = unitsElapsed(p.elapsedSeconds, 60, MAX_STARS);

  return (
    <ClockFrame theme={constellationTheme} accent={accent} state={state}>
      <div style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: stars }, (_, i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              width: "1.5cqmin",
              height: "1.5cqmin",
              borderRadius: "50%",
              background: "var(--clk-ink)",
              left: `${Math.round(hash01(i, 1) * 94 + 2)}%`,
              top: `${Math.round(hash01(i, 2) * 70 + 3)}%`,
              opacity: 0.4 + hash01(i, 3) * 0.6,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: "7cqmin",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1.5cqmin",
        }}
      >
        <span className={classes.time} style={{ fontSize: "12cqmin" }}>
          {p.time}
        </span>
        <span className={classes.label}>
          {t("openConstellationCount", { count: p.elapsedMinutes })}
        </span>
        <span className={classes.label}>{stateLabel(state)}</span>
        {showSession && (
          <span className={classes.label} data-testid="clock-session">
            {sessionLabel(session)}
          </span>
        )}
      </div>
    </ClockFrame>
  );
}
