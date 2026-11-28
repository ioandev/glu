import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1l (fourth set) — an OPEN sign with no closing time, native dark.
 * The sheet's footer grey (#3f3f52) failed 4.5:1 on the near-black card and
 * is lightened here, same call ADR 45 made on the record. The glow rides
 * `color-mix` over the tokens so it re-tints with the chrome accent.
 */
export const neonTheme: ClockTheme = {
  light: {
    background: "#f6f3f7",
    ink: "#0f6b74",
    // Darkened from the sheet's pink: the sign's own glow blends the backdrop
    // to roughly #ebcde1, against which the lighter pink measured 4.06:1.
    accent: "#9d1769",
    onAccent: "#ffffff",
    muted: "#6d6a80",
  },
  dark: {
    background: "#08080c",
    ink: "#7df9ff",
    accent: "#ff6ec7",
    onAccent: "#1c0514",
    muted: "#8b8fb0",
  },
};

export function Neon({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={neonTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6cqmin" }}>
        <span
          style={{
            fontSize: "4.5cqmin",
            letterSpacing: "0.55em",
            textIndent: "0.55em",
            textTransform: "uppercase",
            color: "var(--clk-accent)",
            textShadow:
              "0 0 2cqmin color-mix(in srgb, var(--clk-accent) 70%, transparent), 0 0 8cqmin color-mix(in srgb, var(--clk-accent) 45%, transparent)",
          }}
        >
          {stateLabel(state, "openNeonLabel")}
        </span>
        <span
          className={`${classes.time} ${open.mono}`}
          style={{
            fontSize: "15cqmin",
            textShadow:
              "0 0 2cqmin color-mix(in srgb, var(--clk-ink) 70%, transparent), 0 0 9cqmin color-mix(in srgb, var(--clk-ink) 40%, transparent)",
          }}
        >
          {p.time}
        </span>
        <span className={classes.label}>{t("openNeonFooter")}</span>
      </div>
    </ClockFrame>
  );
}
