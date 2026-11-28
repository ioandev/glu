import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1s (fourth set) — mental steps at a steady cadence. The sheet drew
 * this card dark (#1c1f16 moss over cream text), so the card's palette is the
 * `dark` scheme here and the light one is GLU's own work — flagged because the
 * ADR 47 table (and the registry) call 1s native *light*. The step count is
 * the card's rate (`round(s × 1.7)`), a rendered number rather than drawn
 * units, so it is deliberately uncapped — `unitsElapsed` cannot express a
 * 1.7-per-second cadence and nothing here can draw off the card. The sheet's
 * title green sat at 4.45:1 and is nudged past 4.5.
 */
export const paceTheme: ClockTheme = {
  light: {
    background: "#f1f4e8",
    ink: "#232a18",
    accent: "#4c6032",
    onAccent: "#ffffff",
    muted: "#5c6a45",
  },
  dark: {
    background: "#1c1f16",
    ink: "#e8f0d8",
    accent: "#a9bb8a",
    onAccent: "#1c1f16",
    muted: "#849465",
  },
};

export function Pace({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const steps = Math.round(p.elapsedSeconds * 1.7);

  return (
    <ClockFrame theme={paceTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "3.5cqmin" }}>
        <span className={classes.label}>{stateLabel(state, "openPaceLabel")}</span>
        <span className={classes.time} style={{ fontSize: "20cqmin", fontWeight: 800 }}>
          {t("openPaceCount", { steps })}
        </span>
        <span style={{ fontSize: "4.5cqmin", color: "var(--clk-accent)" }}>
          {t("openPaceCaption", { time: p.time })}
        </span>
        {showSession && (
          <span className={classes.label} data-testid="clock-session">
            {sessionLabel(session)}
          </span>
        )}
      </div>
    </ClockFrame>
  );
}
