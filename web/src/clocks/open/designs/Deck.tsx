import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress, unitsElapsed } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1ah (fourth set) — minutes dealt onto a stack of cards, native light.
 * A card slides under the pile every ten minutes, capped at five behind the top
 * card (the mockup's own ceiling); the count on the face keeps rising. The card
 * faces are `--clk-on-accent` — the paper the palette's accent would print on.
 */
export const deckTheme: ClockTheme = {
  light: {
    background: "#e8e2d6",
    ink: "#2b2620",
    accent: "#8a5a28",
    onAccent: "#fffdf6",
    muted: "#675f4e",
  },
  dark: {
    background: "#17140f",
    ink: "#ece5d6",
    accent: "#c9a25e",
    onAccent: "#2a2318",
    muted: "#a4977e",
  },
};

export function Deck({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  // One card behind the top per ten minutes, at most five (mockup formula).
  const behind = unitsElapsed(p.elapsedSeconds, 600, 4) + 1;

  return (
    <ClockFrame theme={deckTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6cqmin" }}>
        <div style={{ position: "relative", width: "52cqmin", height: "62cqmin" }}>
          {Array.from({ length: behind }, (_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "4.5cqmin",
                background: "var(--clk-on-accent)",
                boxShadow: "0 1.2cqmin 4cqmin color-mix(in srgb, var(--clk-ink) 15%, transparent)",
                transform: `rotate(${(i - 2) * 3}deg) translateY(${-(i * 0.6)}cqmin)`,
              }}
            />
          ))}
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "4.5cqmin",
              background: "var(--clk-on-accent)",
              boxShadow: "0 1.8cqmin 6cqmin color-mix(in srgb, var(--clk-ink) 18%, transparent)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "1cqmin",
            }}
          >
            <span className={classes.time} style={{ fontSize: "22cqmin", fontWeight: 800 }}>
              {p.minutes}
            </span>
            <span className={classes.label}>
              {t("openDeckMinutes", { count: p.elapsedMinutes })}
            </span>
          </div>
        </div>
        <span className={open.mono} style={{ fontSize: "3.8cqmin", color: "var(--clk-muted)" }}>
          {t("openDeckKeepDealing", { time: p.time })}
        </span>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
