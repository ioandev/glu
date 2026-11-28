import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1w (fourth set) — a token earned per five minutes. The card is drawn
 * dark; twelve coins fit the tray (the card's own cap), and everything past
 * them is a "+N" numeral rather than a coin, so a marathon never draws off it.
 */
export const tokensTheme: ClockTheme = {
  light: {
    background: "#f3f0f9",
    ink: "#231933",
    accent: "#6532d1",
    onAccent: "#ffffff",
    muted: "#6a5f7e",
  },
  dark: {
    background: "#141215",
    ink: "#efe9f5",
    accent: "#a78bfa",
    onAccent: "#1d1040",
    muted: "#9d8fb5",
  },
};

const TOKEN_MINUTES = 5;
const TOKEN_SECONDS = TOKEN_MINUTES * 60;
const TRAY = 12;

export function Tokens({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const shown = unitsElapsed(p.elapsedSeconds, TOKEN_SECONDS, TRAY);
  const earned = unitsElapsed(p.elapsedSeconds, TOKEN_SECONDS, Number.MAX_SAFE_INTEGER);
  const overflow = earned - shown;

  return (
    <ClockFrame theme={tokensTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "8cqmin" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "3.5cqmin",
            minHeight: "38cqmin",
            alignContent: "flex-start",
          }}
        >
          {Array.from({ length: shown }, (_, i) => (
            <span
              key={i}
              className={open.mono}
              style={{
                width: "13cqmin",
                height: "13cqmin",
                borderRadius: "50%",
                background: "color-mix(in srgb, var(--clk-ink) 9%, transparent)",
                border: "0.6cqmin solid var(--clk-accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "3.8cqmin",
                color: "var(--clk-accent)",
              }}
            >
              {(i + 1) * TOKEN_MINUTES}
            </span>
          ))}
          {(overflow > 0 || earned === 0) && (
            <span
              className={open.mono}
              style={{ fontSize: "4.1cqmin", color: "var(--clk-muted)", alignSelf: "center" }}
            >
              {overflow > 0 ? `+${overflow}` : t("openTokensFirst")}
            </span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "10.5cqmin", fontWeight: 500 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openTokensLabel")}</span>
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
