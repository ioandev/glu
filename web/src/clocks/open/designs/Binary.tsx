import { useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1ab (fourth set) — the elapsed time in base 2, native dark. Seven
 * bits of whole minutes and six of the seconds within the minute. The bit
 * pattern is math on `openClockProgress` fields, not formatting; minutes wear
 * their low seven bits (the card's own shift does the same), so a run past
 * 127 minutes rolls the register rather than drawing off the card.
 */
export const binaryTheme: ClockTheme = {
  light: {
    background: "#edf2f8",
    ink: "#141e29",
    accent: "#175a92",
    onAccent: "#ffffff",
    muted: "#54637a",
  },
  dark: {
    background: "#0f1115",
    ink: "#dbe4f0",
    accent: "#5aa9e6",
    onAccent: "#071018",
    muted: "#8291a6",
  },
};

function BitRow({ label, value, bits }: { label: string; value: number; bits: number }) {
  return (
    <div style={{ display: "flex", gap: "3.5cqmin", alignItems: "center" }}>
      <span className={classes.label} style={{ width: "10cqmin", letterSpacing: "0.1em" }}>
        {label}
      </span>
      {Array.from({ length: bits }, (_, i) => {
        const on = (value >> (bits - 1 - i)) & 1;
        return (
          <span
            key={i}
            style={{
              width: "7.6cqmin",
              height: "7.6cqmin",
              borderRadius: "1.8cqmin",
              background: on ? "var(--clk-accent)" : "var(--clk-ink)",
              opacity: on ? 1 : 0.1,
            }}
          />
        );
      })}
    </div>
  );
}

export function Binary({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const p = openClockProgress(elapsedMs);

  return (
    <ClockFrame theme={binaryTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "8.8cqmin" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "4.1cqmin" }}>
          <BitRow label={t("openBinaryMin")} value={p.elapsedMinutes % 128} bits={7} />
          <BitRow label={t("openBinarySec")} value={p.elapsedSeconds % 60} bits={6} />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "3.5cqmin" }}>
          <span className={`${classes.time} ${open.mono}`} style={{ fontSize: "8.8cqmin" }}>
            {p.time}
          </span>
          <span className={classes.label}>{stateLabel(state, "openBinaryLabel")}</span>
        </div>
      </div>
    </ClockFrame>
  );
}
