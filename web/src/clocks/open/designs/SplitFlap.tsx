import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1c (fourth set) — departure-board flaps spelling the elapsed time.
 * The flap material is the accent slot (digits ride `onAccent`), so the board
 * keeps its dark faces in both schemes; the seam across each flap is the card
 * background at half opacity. Flaps slim down once the hour digit arrives so
 * `1:00:00` still fits the card.
 */
export const splitFlapTheme: ClockTheme = {
  light: {
    background: "#e9e4da",
    ink: "#26241f",
    accent: "#26241f",
    onAccent: "#f4efe4",
    muted: "#5f584d",
  },
  dark: {
    background: "#17140f",
    ink: "#f4efe4",
    accent: "#2e2a24",
    onAccent: "#f4efe4",
    muted: "#a89f8e",
  },
};

export function SplitFlap({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const chars = p.time.split("");
  const wide = chars.length > 5;

  return (
    <ClockFrame theme={splitFlapTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7.5cqmin" }}>
        <div style={{ display: "flex", gap: "1.5cqmin", alignItems: "center" }}>
          {chars.map((ch, i) => (
            <span
              key={i}
              className={classes.time}
              style={{
                minWidth: ch === ":" ? (wide ? "5.5cqmin" : "7.5cqmin") : wide ? "11.5cqmin" : "15cqmin",
                height: "22cqmin",
                borderRadius: "2.4cqmin",
                background: "var(--clk-accent)",
                color: "var(--clk-on-accent)",
                fontSize: wide ? "9.5cqmin" : "12.5cqmin",
                fontWeight: 500,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: "50%",
                  height: "0.6cqmin",
                  background: "var(--clk-bg)",
                  opacity: 0.55,
                }}
              />
              {ch}
            </span>
          ))}
        </div>
        <span className={classes.label} style={{ letterSpacing: "0.36em" }}>
          {stateLabel(state, "openSplitFlapLabel")}
        </span>
      </div>
    </ClockFrame>
  );
}
