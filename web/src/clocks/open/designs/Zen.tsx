import { useLocale, useTranslations } from "next-intl";
import { ClockFrame, useStateLabel } from "../../ClockFrame";
import { spellMinutes } from "../../designs/wordsNumbers";
import { openClockProgress } from "../../progress";
import type { OpenClockProps } from "../../types";
import type { ClockTheme } from "@/theme/palette";
import classes from "../../clock.module.css";

/**
 * Mockup 1am (fourth set) — almost nothing, native light: a breathing dot, the
 * elapsed time spoken rather than counted, and the reminder that there is only
 * the work. Numbers are spelled by `wordsNumbers.ts`'s per-locale rules
 * (ADR 44), same as the Words designs; no digits appear at all.
 */
export const zenTheme: ClockTheme = {
  light: {
    background: "#f6f4ef",
    ink: "#3c3a36",
    accent: "#7d7668",
    onAccent: "#ffffff",
    muted: "#6e6859",
  },
  dark: {
    background: "#181713",
    ink: "#e9e6dd",
    accent: "#c2bba8",
    onAccent: "#16150f",
    muted: "#9a958a",
  },
};

export function Zen({ elapsedMs, state, accent }: OpenClockProps) {
  const stateLabel = useStateLabel();
  const t = useTranslations("clock");
  const locale = useLocale();
  const p = openClockProgress(elapsedMs);
  const hours = Math.floor(p.elapsedSeconds / 3600);
  const minutesOfHour = p.elapsedMinutes % 60;
  // The mockup's spoken ladder: seconds under a minute, minutes under an hour,
  // then hours with the leftover minutes. `spellMinutes` falls back to digits
  // past 99, so a marathon degrades gracefully rather than throwing.
  const spoken =
    p.elapsedSeconds < 60
      ? t("openZenSeconds", {
          spelled: spellMinutes(p.elapsedSeconds, locale),
          count: p.elapsedSeconds,
        })
      : hours === 0
        ? t("openZenMinutes", {
            spelled: spellMinutes(p.elapsedMinutes, locale),
            count: p.elapsedMinutes,
          })
        : minutesOfHour === 0
          ? t("openZenHoursOnly", { hours, spelledHours: spellMinutes(hours, locale) })
          : t("openZenHoursMinutes", {
              hours,
              spelledHours: spellMinutes(hours, locale),
              minutes: minutesOfHour,
              spelledMinutes: spellMinutes(minutesOfHour, locale),
            });

  return (
    <ClockFrame theme={zenTheme} accent={accent} state={state}>
      <div className={classes.center} style={{ gap: "6cqmin", padding: "0 10cqmin" }}>
        <span
          style={{
            width: "3cqmin",
            height: "3cqmin",
            borderRadius: "50%",
            background: "var(--clk-ink)",
            opacity: p.elapsedSeconds % 2 === 0 ? 1 : 0.25,
          }}
        />
        <span
          style={{
            fontSize: "8.5cqmin",
            fontWeight: 300,
            letterSpacing: "0.03em",
            textAlign: "center",
          }}
        >
          {spoken}
        </span>
        {/* The mockup's subtitle is quiet lowercase prose, not the roster's
            letterspaced caps — styled inline to keep it that way. */}
        <span style={{ fontSize: "4cqmin", color: "var(--clk-muted)", textAlign: "center" }}>
          {stateLabel(state, "openZenLabel")}
        </span>
      </div>
    </ClockFrame>
  );
}
