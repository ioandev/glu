import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1t (fourth set) — kilometres of thought travelled. The sheet drew
 * this card *light* (#fdf1e4 cream over browns), so the card's palette is the
 * `light` scheme here and the dark one is GLU's own work — flagged because
 * the ADR 47 table (and the registry) call 1t native *dark*; it looks
 * swapped with 1s on the sheet. The odometer is the card's rate
 * (0.1 km per minute, `s / 600`), shown to one decimal through an ICU number
 * format so the separator is the locale's, never a `toFixed` — and it is a
 * rendered number, uncapped on purpose. The sheet's caption tans are
 * darkened to clear 4.5:1.
 */
export const distanceTheme: ClockTheme = {
  light: {
    background: "#fdf1e4",
    ink: "#6b3f14",
    accent: "#8a5420",
    onAccent: "#ffffff",
    muted: "#7f5c33",
  },
  dark: {
    background: "#201409",
    ink: "#f2e2cd",
    accent: "#d9954f",
    onAccent: "#2a1a08",
    muted: "#b3936d",
  },
};

export function Distance({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={distanceTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span className={classes.label}>{t("openDistanceTitle")}</span>
          {showSession && (
            <span className={classes.label} data-testid="clock-session">
              {sessionLabel(session)}
            </span>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "24cqmin", fontWeight: 800 }}>
            {t(
              "openDistanceKm",
              { km: p.elapsedSeconds / 600 },
              { number: { oneDecimal: { minimumFractionDigits: 1, maximumFractionDigits: 1 } } },
            )}
          </span>
          <span style={{ fontSize: "5cqmin", color: "var(--clk-muted)" }}>
            {t("openDistanceUnit")}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span className={classes.time} style={{ fontSize: "7cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openDistanceLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
