import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1v (fourth set) — a candle pooling upward, native dark. The pool
 * widens with the square root of the seconds put in and caps well inside the
 * card, so a marathon melts no further than the wax the frame can hold.
 */
export const waxTheme: ClockTheme = {
  light: {
    background: "#f8efdd",
    ink: "#33261a",
    accent: "#a35410",
    onAccent: "#ffffff",
    muted: "#71604a",
  },
  dark: {
    background: "#221c17",
    ink: "#f3e4c8",
    accent: "#ff9d3c",
    onAccent: "#3a2408",
    muted: "#a08363",
  },
};

export function Wax({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  // Card formula: 90px + min(140px, sqrt(s) * 2.4px) on a 340px card, in cqmin.
  const poolW = 26.5 + Math.min(41, Math.sqrt(p.elapsedSeconds) * 0.71);

  return (
    <ClockFrame theme={waxTheme} accent={accent} state={state}>
      <div
        className={classes.pad}
        style={{ alignItems: "center", justifyContent: "flex-end", gap: "7cqmin" }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <span
            style={{
              width: "4.7cqmin",
              height: "7cqmin",
              borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
              background:
                "radial-gradient(circle at 50% 70%, color-mix(in srgb, var(--clk-ink) 55%, var(--clk-accent)), var(--clk-accent) 70%, transparent)",
              boxShadow: "0 0 10cqmin color-mix(in srgb, var(--clk-accent) 55%, transparent)",
            }}
          />
          <span
            style={{
              width: "0.6cqmin",
              height: "2.4cqmin",
              background: "var(--clk-muted)",
              opacity: 0.7,
            }}
          />
          <div
            style={{
              width: "21.8cqmin",
              height: "35cqmin",
              borderRadius: "2.4cqmin 2.4cqmin 1.2cqmin 1.2cqmin",
              background:
                "linear-gradient(var(--clk-ink), color-mix(in srgb, var(--clk-ink) 86%, var(--clk-accent)))",
            }}
          />
          <div
            style={{
              width: `${poolW}cqmin`,
              height: "4.1cqmin",
              borderRadius: "50%",
              background: "color-mix(in srgb, var(--clk-ink) 86%, var(--clk-accent))",
              marginTop: "-2cqmin",
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={classes.time} style={{ fontSize: "10cqmin", fontWeight: 500 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openWaxLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
