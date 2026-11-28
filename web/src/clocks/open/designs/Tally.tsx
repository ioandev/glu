import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1e (fourth set) — a wall of minute marks scored in fives, native
 * light. The wall draws at most 100 minutes (20 groups, the card's own
 * ceiling); everything past that is the card's "+N more" line, so a marathon
 * never draws off the card while the digits keep telling the truth.
 */
export const tallyTheme: ClockTheme = {
  light: {
    background: "#f4f0e6",
    ink: "#2a2620",
    accent: "#c0392b",
    onAccent: "#ffffff",
    muted: "#6b6049",
  },
  dark: {
    background: "#191713",
    ink: "#ece5d4",
    accent: "#d95f4e",
    onAccent: "#2b0d08",
    muted: "#a3987e",
  },
};

const MAX_MARK_MINUTES = 100;

export function Tally({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const minsShown = unitsElapsed(p.elapsedSeconds, 60, MAX_MARK_MINUTES);
  const groups = Math.min(MAX_MARK_MINUTES / 5, Math.ceil(Math.max(minsShown, 1) / 5));
  const overflow = p.elapsedMinutes - MAX_MARK_MINUTES;

  return (
    <ClockFrame theme={tallyTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "7.5cqmin" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "4.5cqmin",
            minHeight: "56cqmin",
            alignContent: "flex-start",
          }}
        >
          {Array.from({ length: groups }, (_, g) => {
            const done = Math.min(5, Math.max(0, minsShown - g * 5));
            return (
              <div
                key={g}
                style={{
                  position: "relative",
                  display: "flex",
                  gap: "1.5cqmin",
                  padding: "0.9cqmin 0.6cqmin",
                }}
              >
                {Array.from({ length: 4 }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      width: "1.2cqmin",
                      height: "10cqmin",
                      borderRadius: "0.6cqmin",
                      background: i < Math.min(done, 4) ? "var(--clk-ink)" : "var(--clk-muted)",
                      opacity: i < Math.min(done, 4) ? 1 : 0.35,
                    }}
                  />
                ))}
                {done === 5 && (
                  <span
                    style={{
                      position: "absolute",
                      left: "-0.9cqmin",
                      top: "4cqmin",
                      width: "12.4cqmin",
                      height: "1.2cqmin",
                      borderRadius: "0.6cqmin",
                      background: "var(--clk-accent)",
                      transform: "rotate(-24deg)",
                    }}
                  />
                )}
              </div>
            );
          })}
          {overflow > 0 && (
            <span
              className={open.mono}
              style={{ fontSize: "4cqmin", color: "var(--clk-muted)", alignSelf: "center" }}
            >
              {t("openTallyMore", { count: overflow })}
            </span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "11cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openTallyLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
