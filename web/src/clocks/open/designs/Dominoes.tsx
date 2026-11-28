import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1ae (fourth set) — a chain tipping, never ending, native light. Ten
 * dominoes on the table; one tips per minute via `unitsElapsed`, capped at
 * nine so the last one is always still standing — the chain never finishes,
 * only the count in the caption keeps climbing.
 */
export const dominoesTheme: ClockTheme = {
  light: {
    background: "#eceff4",
    ink: "#252a33",
    accent: "#3f57c6",
    onAccent: "#ffffff",
    muted: "#5f6a80",
  },
  dark: {
    background: "#151920",
    ink: "#e9edf4",
    accent: "#9db1ff",
    onAccent: "#101a3c",
    muted: "#9aa5bc",
  },
};

const SLOTS = 10;

export function Dominoes({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const fallen = unitsElapsed(p.elapsedSeconds, 60, SLOTS - 1);

  return (
    <ClockFrame theme={dominoesTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "9.4cqmin" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "3.3cqmin", height: "32cqmin" }}>
          {Array.from({ length: SLOTS }, (_, i) => {
            const tipped = i < fallen;
            return (
              <span
                key={i}
                style={{
                  width: "5.4cqmin",
                  height: "25.9cqmin",
                  borderRadius: "1.5cqmin",
                  // The card's pale fallen grey stays a mix, so `--clk-muted`
                  // itself can be dark enough for the caption text.
                  background: tipped
                    ? "color-mix(in srgb, var(--clk-muted) 60%, var(--clk-bg))"
                    : "var(--clk-ink)",
                  transform: tipped ? "rotate(62deg)" : undefined,
                  transformOrigin: "bottom right",
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "11.2cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>
            {t("openDominoesTipped", { count: p.elapsedMinutes })}
          </span>
        </div>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
