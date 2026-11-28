import type { ReactNode } from "react";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1y (fourth set) — seconds streaming past a gate, native light. The
 * stream is the total elapsed seconds, four digits deep like the card draws
 * them; the row is wider than the frame on purpose, so the outermost numbers
 * clip at the edges mid-stream. The count is math on `elapsedSeconds`, not a
 * time format — the readout below stays the shared formatter's.
 */
export const tickerTheme: ClockTheme = {
  light: {
    background: "#f7f5f0",
    ink: "#191817",
    accent: "#a84a1d",
    onAccent: "#ffffff",
    muted: "#6f6a5e",
  },
  dark: {
    background: "#15130f",
    ink: "#f0ede4",
    accent: "#e89b4e",
    onAccent: "#2a1503",
    muted: "#a49d8f",
  },
};

export function Ticker({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);

  const num = (d: number): ReactNode => {
    const v = p.elapsedSeconds + d;
    const current = d === 0;
    return (
      <span
        key={d}
        className={open.mono}
        style={
          current
            ? { fontSize: "13.5cqmin", color: "var(--clk-ink)" }
            : { fontSize: "6.5cqmin", color: "var(--clk-muted)" }
        }
      >
        {v < 0 ? "" : String(v).padStart(4, "0")}
      </span>
    );
  };
  const gate = (key: string): ReactNode => (
    <span
      key={key}
      style={{
        width: "0.6cqmin",
        height: "10cqmin",
        borderRadius: "0.3cqmin",
        background: "var(--clk-accent)",
        opacity: 0.8,
      }}
    />
  );

  return (
    <ClockFrame theme={tickerTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "7cqmin" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6.5cqmin",
            whiteSpace: "nowrap",
            maxWidth: "100%",
          }}
        >
          {[num(-2), num(-1), gate("in"), num(0), gate("out"), num(1), num(2)]}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1.2cqmin",
          }}
        >
          <span className={classes.time} style={{ fontSize: "9.4cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label} style={{ letterSpacing: "0.4em" }}>
            {stateLabel(state, "openTickerLabel")}
          </span>
        </div>
      </div>
    </ClockFrame>
  );
}
