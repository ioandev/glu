import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1an (fourth set) — a comet on an endless orbit, one lap per minute,
 * native dark. The head rides `minuteFraction` continuously; the conic trail
 * fades in behind it. The mask's black is alpha, not paint — the only colours
 * rendered are the tokens'.
 */
export const cometTheme: ClockTheme = {
  light: {
    background: "#f1effa",
    ink: "#1f1a3a",
    accent: "#a8790f",
    onAccent: "#ffffff",
    muted: "#5b5488",
  },
  dark: {
    background: "#0d0b1e",
    ink: "#efeaff",
    accent: "#ffe08a",
    onAccent: "#2a2105",
    muted: "#8d86c2",
  },
};

const RING_MASK =
  "radial-gradient(circle, transparent 68%, #000 69%, #000 82%, transparent 83%)";

export function Comet({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const angle = p.minuteFraction * 360;

  return (
    <ClockFrame theme={cometTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "5cqmin" }}>
        <div style={{ position: "relative", width: "70cqmin", height: "70cqmin" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              background: `conic-gradient(from ${angle + 20}deg, transparent 0deg, var(--clk-accent) 70deg, transparent 70deg)`,
              opacity: 0.3,
              WebkitMask: RING_MASK,
              mask: RING_MASK,
            }}
          />
          <div style={{ position: "absolute", inset: 0, transform: `rotate(${angle}deg)` }}>
            <span
              style={{
                position: "absolute",
                left: "calc(50% - 2.6cqmin)",
                top: "-0.6cqmin",
                width: "5.2cqmin",
                height: "5.2cqmin",
                borderRadius: "50%",
                background: "var(--clk-accent)",
                boxShadow: "0 0 6.5cqmin color-mix(in srgb, var(--clk-accent) 90%, transparent)",
              }}
            />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "1.5cqmin",
            }}
          >
            <span className={classes.time} style={{ fontSize: "12cqmin" }}>
              {p.time}
            </span>
            <span className={classes.label}>
              {t("openCometOrbit", { number: p.elapsedMinutes + 1 })}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3cqmin" }}>
          <span className={classes.label}>{stateLabel(state)}</span>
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
