import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1aa (fourth set) — hi-score mode, no game over, native dark. The
 * score is points for the seconds put in (40 a second, the card's rate) and
 * never stops climbing. The lives row is the session count, per ADR 45's
 * precedent on the countdown cabinet.
 */
export const arcadeTheme: ClockTheme = {
  light: {
    background: "#f3eefb",
    ink: "#1b0838",
    accent: "#b81358",
    onAccent: "#ffffff",
    muted: "#5c4a80",
  },
  dark: {
    background: "#0d0221",
    ink: "#f8f8ff",
    accent: "#ff2975",
    onAccent: "#22000d",
    muted: "#9a8ec0",
  },
};

const LIVES = 4;

export function Arcade({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const score = String(p.elapsedSeconds * 40).padStart(7, "0");
  const lit = Math.min(LIVES, session);

  return (
    <ClockFrame theme={arcadeTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6cqmin" }}>
        <span
          className={classes.label}
          style={{ letterSpacing: "0.55em", color: "var(--clk-accent)" }}
        >
          {stateLabel(state, "openArcadeLabel")}
        </span>
        <span
          className={`${classes.time} ${open.mono}`}
          style={{
            fontSize: "15cqmin",
            fontWeight: 500,
            // The cabinet's chromatic offset, in the palette's own two colours.
            textShadow:
              "0.45cqmin 0.45cqmin 0 var(--clk-accent), -0.45cqmin -0.45cqmin 0 color-mix(in srgb, var(--clk-accent) 40%, var(--clk-muted))",
          }}
        >
          {score}
        </span>
        <span className={classes.label} style={{ fontSize: "3.5cqmin" }}>
          {t("openArcadeTime", { time: p.time })}
        </span>
        {showSession && (
          <div
            data-testid="clock-session"
            style={{ display: "flex", alignItems: "center", gap: "1.6cqmin" }}
          >
            {Array.from({ length: LIVES }, (_, i) => (
              <span
                key={i}
                style={{
                  display: "block",
                  width: "4cqmin",
                  height: "4cqmin",
                  background: "var(--clk-accent)",
                  clipPath: "polygon(50% 100%, 0 35%, 20% 0, 50% 25%, 80% 0, 100% 35%)",
                  opacity: i < lit ? 1 : 0.25,
                }}
              />
            ))}
            <span className={classes.label}>{session}</span>
          </div>
        )}
      </div>
    </ClockFrame>
  );
}
