import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1k (fourth set) — a journal appending a line a minute, native dark.
 * The countdown roster's Log points at what is left; this one only appends.
 * The window is the last five logged minutes plus the one in progress, so the
 * card bounds itself. Palette shared in spirit with the countdown Log — the
 * sheets drew the same terminal green.
 */
export const logTheme: ClockTheme = {
  light: {
    background: "#eef6f0",
    ink: "#0c1210",
    accent: "#12703c",
    onAccent: "#ffffff",
    muted: "#4a6a55",
  },
  dark: {
    background: "#0c1210",
    ink: "#8ef0a8",
    accent: "#8ef0a8",
    onAccent: "#04150a",
    muted: "#5c8f6c",
  },
};

const LINES = 6;

export function Log({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const minsIn = p.elapsedMinutes;

  return (
    <ClockFrame theme={logTheme} accent={accent} state={state}>
      <div
        className={`${classes.pad} ${open.mono}`}
        style={{ justifyContent: "flex-end", gap: "2cqmin" }}
      >
        {Array.from({ length: LINES }, (_, i) => {
          const minute = minsIn - (LINES - 1) + i;
          if (minute < 0) {
            return (
              <span
                key={i}
                style={{ fontSize: "3.8cqmin", color: "var(--clk-muted)", opacity: 0.3 }}
              >
                ·
              </span>
            );
          }
          const current = minute === minsIn;
          return (
            <span
              key={i}
              style={{
                fontSize: "3.8cqmin",
                color: current ? "var(--clk-accent)" : "var(--clk-muted)",
                paddingLeft: current ? undefined : "2ch",
              }}
            >
              {current
                ? t("openLogInProgress", { minute: String(minute).padStart(2, "0") })
                : t("openLogLogged", { minute: String(minute).padStart(2, "0") })}
            </span>
          );
        })}
        <span
          className={classes.time}
          style={{ fontSize: "9cqmin", color: "var(--clk-accent)", marginTop: "3.5cqmin" }}
        >
          ▲ {p.time}
        </span>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
