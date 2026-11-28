import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1o (fourth set) — moon phases cycling, still waxing, native dark.
 * The card's 8-minute lunation (`(s % 480) / 480`) becomes a continuous
 * hard-stop gradient sweep; the cycle counter is uncapped on purpose — it is
 * rendered copy, not drawn geometry, so a marathon cannot draw off the card.
 * "Still waxing" is only said while running; paused/done fall back to the
 * shared label. The sheet's caption grey is lightened to clear 4.5:1.
 */
export const lunarTheme: ClockTheme = {
  light: {
    background: "#eef1f8",
    ink: "#232a40",
    accent: "#3d4d79",
    onAccent: "#ffffff",
    muted: "#566180",
  },
  dark: {
    background: "#12141c",
    ink: "#e9ecf5",
    accent: "#dfe4f2",
    onAccent: "#12141c",
    muted: "#8a92ad",
  },
};

export function Lunar({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);
  const phase = ((p.elapsedSeconds % 480) + p.secondFraction) / 480;
  const fill = (phase * 100).toFixed(1);
  const cycle = Math.floor(p.elapsedSeconds / 480) + 1;

  return (
    <ClockFrame theme={lunarTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "8cqmin" }}>
        <span
          style={{
            width: "38cqmin",
            height: "38cqmin",
            borderRadius: "50%",
            border: "0.3cqmin solid color-mix(in srgb, var(--clk-muted) 50%, var(--clk-bg))",
            background: `linear-gradient(90deg, var(--clk-accent) ${fill}%, color-mix(in srgb, var(--clk-ink) 10%, var(--clk-bg)) ${fill}%)`,
          }}
        />
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5cqmin" }}
        >
          <span className={classes.time} style={{ fontSize: "12cqmin" }}>
            {p.time}
          </span>
          <span className={classes.label}>
            {state === "running" ? t("openLunarCaption", { cycle }) : stateLabel(state)}
          </span>
        </div>
      </div>
    </ClockFrame>
  );
}
