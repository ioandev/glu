import { useTranslations } from "next-intl";
import { ClockFrame, sessionLabel, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1g (fourth set) — an orbiting dot that laps the track every minute,
 * native dark. The dot rides `minuteFraction` (the loop is the denominator,
 * ADR 47); the lap counter is the minute you are inside, uncapped, because a
 * numeral cannot draw off the card.
 */
export const lapsTheme: ClockTheme = {
  light: {
    background: "#f0f4f2",
    ink: "#14201c",
    accent: "#0f8f68",
    onAccent: "#ffffff",
    muted: "#4d5c70",
  },
  dark: {
    background: "#101422",
    ink: "#eafcf5",
    accent: "#63e6be",
    onAccent: "#04241a",
    muted: "#7d89b3",
  },
};

export function Laps({ elapsedMs, session, showSession, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={lapsTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6.5cqmin" }}>
        <div style={{ position: "relative", width: "66cqmin", height: "66cqmin" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "0.6cqmin solid var(--clk-muted)",
              opacity: 0.4,
            }}
          />
          <div
            style={{ position: "absolute", inset: 0, transform: `rotate(${p.minuteFraction * 360}deg)` }}
          >
            <span
              style={{
                position: "absolute",
                left: "calc(50% - 2.4cqmin)",
                top: "-2.4cqmin",
                width: "4.8cqmin",
                height: "4.8cqmin",
                borderRadius: "50%",
                background: "var(--clk-accent)",
                boxShadow: "0 0 5cqmin var(--clk-accent)",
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
            <span className={classes.time} style={{ fontSize: "11cqmin" }}>
              {p.time}
            </span>
            <span className={classes.label}>{t("openLapsLap", { lap: p.elapsedMinutes + 1 })}</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4cqmin" }}>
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
