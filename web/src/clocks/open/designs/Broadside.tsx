import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1h (fourth set) — MIN and SEC stacked at poster scale. The card is
 * drawn dark but ADR 47 names light the native scheme, so the light palette is
 * the same poster inverted (black on white, the sheet's spirit) and the dark
 * palette keeps the card's exact inks. Pure typography: the accent slot repeats
 * the ink, the Log precedent.
 */
export const broadsideTheme: ClockTheme = {
  light: {
    background: "#f2f2f2",
    ink: "#191919",
    accent: "#191919",
    onAccent: "#f2f2f2",
    muted: "#6a6a6a",
  },
  dark: {
    background: "#191919",
    ink: "#f2f2f2",
    accent: "#f2f2f2",
    onAccent: "#191919",
    muted: "#8f8f8f",
  },
};

export function Broadside({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={broadsideTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "space-between" }}>
        <span className={classes.label}>{stateLabel(state, "openBroadsideLabel")}</span>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span
            className={classes.time}
            style={{ fontSize: "32cqmin", fontWeight: 900, lineHeight: 0.95, letterSpacing: "-0.02em" }}
          >
            {p.minutes.padStart(2, "0")}
          </span>
          <span
            style={{
              fontSize: "13cqmin",
              fontWeight: 900,
              lineHeight: 0.95,
              color: "var(--clk-muted)",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            {t("openBroadsideMinSec", { sec: p.seconds })}
          </span>
        </div>
        <span className={classes.label} style={{ letterSpacing: "0.12em" }}>
          {t("openBroadsideFooter")}
        </span>
      </div>
    </ClockFrame>
  );
}
