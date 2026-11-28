import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1ad (fourth set) — a transit line with a station every five minutes,
 * native light. The five stations are a rolling window (three passed, the one
 * just reached, the next one out), so the line never draws off the card no
 * matter how long the ride; the train's advance toward the next stop is
 * continuous in `elapsedMs` over the five-minute cycle.
 */
export const lineTheme: ClockTheme = {
  light: {
    background: "#fbfaf7",
    ink: "#1c1b18",
    accent: "#b8452e",
    onAccent: "#ffffff",
    muted: "#6f695b",
  },
  dark: {
    background: "#191713",
    ink: "#efeadf",
    accent: "#ff8a66",
    onAccent: "#33120a",
    muted: "#a29a88",
  },
};

const STATIONS = 5;
const STATION_MINUTES = 5;
const CYCLE_MS = STATION_MINUTES * 60000;

export function Line({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const frac = (Math.max(0, elapsedMs) % CYCLE_MS) / CYCLE_MS;
  const stationBase = Math.floor(p.elapsedMinutes / STATION_MINUTES) * STATION_MINUTES;
  const nextStop = STATION_MINUTES - (p.elapsedMinutes % STATION_MINUTES);

  return (
    <ClockFrame theme={lineTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "8.8cqmin" }}>
        <span className={classes.time} style={{ fontSize: "12.9cqmin", fontWeight: 500 }}>
          {p.time}
        </span>
        <div style={{ position: "relative", height: "17.6cqmin" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: "4.1cqmin",
              height: "1.2cqmin",
              borderRadius: "0.6cqmin",
              background: "var(--clk-muted)",
              opacity: 0.35,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: "4.1cqmin",
              height: "1.2cqmin",
              borderRadius: "0.6cqmin",
              background: "var(--clk-accent)",
              width: `${75 + frac * 25}%`,
            }}
          />
          {Array.from({ length: STATIONS }, (_, i) => {
            const passed = i < STATIONS - 1;
            const minute = Math.max(0, stationBase - 15 + i * STATION_MINUTES);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  top: "2.4cqmin",
                  left: `calc(${i * 25}% - 2.4cqmin)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "2.4cqmin",
                }}
              >
                <span
                  style={{
                    width: "4.7cqmin",
                    height: "4.7cqmin",
                    borderRadius: "50%",
                    boxSizing: "border-box",
                    background: passed ? "var(--clk-accent)" : "var(--clk-bg)",
                    border: passed
                      ? "0.9cqmin solid var(--clk-accent)"
                      : "0.9cqmin solid color-mix(in srgb, var(--clk-muted) 50%, var(--clk-bg))",
                  }}
                />
                <span
                  className={open.mono}
                  style={{ fontSize: "3cqmin", color: "var(--clk-muted)" }}
                >
                  {`'${String(minute).padStart(2, "0")}`}
                </span>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5cqmin" }}>
          <span className={classes.label}>{t("openLineNext", { count: nextStop })}</span>
          <span className={classes.label}>{stateLabel(state)}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
