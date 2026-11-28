import { useLocale, useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { spellMinutes } from "../../designs/wordsNumbers";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";
import open from "../designs.module.css";

/**
 * Mockup 1x (fourth set) — the elapsed time, plain spoken. The card is drawn
 * dark and carries no digits at all: the sentence is the whole answer, spelled
 * by each locale's own rules via `wordsNumbers.ts` (per-locale rules, not
 * countdown-shaped — ADR 47). Under a minute it speaks seconds; past the hour
 * it speaks hours and the minutes within it, so nothing ever falls back to
 * digits on a real run.
 */
export const wordsTheme: ClockTheme = {
  light: {
    background: "#f5f2ea",
    ink: "#1c1b1a",
    accent: "#7a5a2e",
    onAccent: "#ffffff",
    muted: "#6e695f",
  },
  dark: {
    background: "#1c1b1a",
    ink: "#f3efe6",
    accent: "#d8b979",
    onAccent: "#241d0d",
    muted: "#a49d8f",
  },
};

export function Words({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const locale = useLocale();
  const p = openClockProgress(elapsedMs);
  const hours = Math.floor(p.elapsedMinutes / 60);
  const minutesOfHour = p.elapsedMinutes % 60;

  let sentence: string;
  if (p.elapsedSeconds < 60) {
    sentence = t("openWordsSeconds", {
      spelled: spellMinutes(p.elapsedSeconds, locale),
      count: p.elapsedSeconds,
    });
  } else if (hours === 0) {
    sentence = t("openWordsSentence", {
      spelled: spellMinutes(p.elapsedMinutes, locale),
      count: p.elapsedMinutes,
    });
  } else if (minutesOfHour === 0) {
    sentence = t("openWordsHours", { spelled: spellMinutes(hours, locale), count: hours });
  } else {
    sentence = t("openWordsHoursMinutes", {
      spelledHours: spellMinutes(hours, locale),
      hours,
      spelledMinutes: spellMinutes(minutesOfHour, locale),
      minutes: minutesOfHour,
    });
  }

  return (
    <ClockFrame theme={wordsTheme} accent={accent} state={state}>
      <div className={classes.pad} style={{ justifyContent: "center", gap: "5cqmin" }}>
        <span className={classes.label} style={{ letterSpacing: "0.35em" }}>
          {t("openWordsLead")}
        </span>
        <span style={{ fontSize: "12.9cqmin", fontWeight: 500, lineHeight: 1.15 }}>
          {sentence}
        </span>
        {/* The card's closing line is lowercase on purpose — no `label` class,
            since that would uppercase it. */}
        <span
          className={open.mono}
          style={{
            fontSize: "3.2cqmin",
            letterSpacing: "0.2em",
            color: "var(--clk-muted)",
            marginTop: "3cqmin",
          }}
        >
          {t("openWordsTail")}
        </span>
        <span className={classes.label}>{stateLabel(state)}</span>
      </div>
    </ClockFrame>
  );
}
