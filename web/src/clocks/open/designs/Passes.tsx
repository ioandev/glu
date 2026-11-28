import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1ai (fourth set) — a 48-cell grid painted a cell per half minute,
 * repainted pass by pass (one pass = 24 minutes), native dark. The mockup
 * rotates four paint colours; the token palette has one accent, so each pass
 * paints accent over the previous pass's muted — the repainting still reads,
 * pass one over empty ink-tinted cells, later passes over muted ones.
 */
export const passesTheme: ClockTheme = {
  light: {
    background: "#eef2ea",
    ink: "#16201a",
    accent: "#0c8a58",
    onAccent: "#ffffff",
    muted: "#4f6354",
  },
  dark: {
    background: "#101210",
    ink: "#e8f0e2",
    accent: "#34d399",
    onAccent: "#062d1f",
    muted: "#90a48c",
  },
};

const CELLS = 48;
const CELL_SECONDS = 30;
const PASS_SECONDS = CELLS * CELL_SECONDS;

export function Passes({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const pass = Math.floor(p.elapsedSeconds / PASS_SECONDS);
  // The window is elapsed-mod-pass, so a marathon repaints instead of
  // overflowing the grid (ADR 47's modulo answer to ADR 07's ceiling).
  const lit = unitsElapsed(p.elapsedSeconds % PASS_SECONDS, CELL_SECONDS, CELLS);

  return (
    <ClockFrame theme={passesTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6cqmin" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 8cqmin)", gap: "1.5cqmin" }}>
          {Array.from({ length: CELLS }, (_, i) => {
            const painted = i < lit;
            return (
              <span
                key={i}
                style={{
                  width: "8cqmin",
                  height: "8cqmin",
                  borderRadius: "1.8cqmin",
                  background: painted
                    ? "var(--clk-accent)"
                    : pass > 0
                      ? "var(--clk-muted)"
                      : "var(--clk-ink)",
                  opacity: painted ? 1 : pass > 0 ? 0.55 : 0.08,
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "8cqmin" }}>
            {p.time}
          </span>
          <span className={classes.label}>{t("openPassesPass", { number: pass + 1 })}</span>
        </div>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
