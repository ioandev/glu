import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1u (fourth set) — a tree ring per ten minutes, native light. The
 * heartwood dot is ring zero, so the count is `1 + unitsElapsed(s, 600, 8)`
 * — the card's own `min(9, …)` ceiling, kept: past ninety minutes the trunk
 * stops widening rather than drawing off the card. Ring geometry, the
 * every-third thick ring and the outward opacity fade are the sheet's; its
 * pale label tan is darkened to clear 4.5:1.
 */
export const ringsTheme: ClockTheme = {
  light: {
    background: "#f5efe4",
    ink: "#4d3a20",
    accent: "#6b4e2a",
    onAccent: "#ffffff",
    muted: "#7a6238",
  },
  dark: {
    background: "#171310",
    ink: "#ead9bd",
    accent: "#c89b62",
    onAccent: "#241704",
    muted: "#9a8563",
  },
};

export function Rings({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const p = openClockProgress(elapsedMs);
  const count = 1 + unitsElapsed(p.elapsedSeconds, 600, 8);

  return (
    <ClockFrame theme={ringsTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6cqmin" }}>
        <div style={{ position: "relative", width: "64cqmin", height: "64cqmin" }}>
          {Array.from({ length: count }, (_, i) => {
            const size = (((34 + i * 24) / 230) * 64).toFixed(2);
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: "translate(-50%, -50%)",
                  width: `${size}cqmin`,
                  height: `${size}cqmin`,
                  borderRadius: "50%",
                  border: `${i % 3 === 0 ? "0.9" : "0.6"}cqmin solid color-mix(in srgb, var(--clk-accent) 70%, var(--clk-bg))`,
                  opacity: 0.95 - i * 0.08,
                }}
              />
            );
          })}
          <span
            style={{
              position: "absolute",
              left: "calc(50% - 2cqmin)",
              top: "calc(50% - 2cqmin)",
              width: "4cqmin",
              height: "4cqmin",
              borderRadius: "50%",
              background: "var(--clk-accent)",
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3cqmin" }}>
          <span className={classes.time} style={{ fontSize: "10cqmin", fontWeight: 700 }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openRingsLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
