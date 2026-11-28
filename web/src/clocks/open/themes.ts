import type { ClockTheme } from "@/theme/palette";
import { OPEN_CLOCKS } from "./registry";

/**
 * The open roster's palettes, keyed by id — `../themes.ts`'s twin (ADR 47).
 * ADR 15's token layer and ADR 08's page painting consume whichever map the
 * build's mode module hands them, so the chrome layer still never imports a
 * clock component.
 */
export const OPEN_CLOCK_THEME_BY_ID: Record<string, ClockTheme> = Object.fromEntries(
  OPEN_CLOCKS.map((clock) => [clock.id, clock.theme]),
);

/**
 * The open roster's named extremes, same purpose as ADR 15's: a fixed,
 * reviewable set rather than a moving target. Neon is the most saturated card
 * on the sheet, Arcade the darkest cabinet, Zen the palest.
 */
export const OPEN_EXTREME_PALETTE_IDS = ["neon", "arcade", "zen"] as const;
