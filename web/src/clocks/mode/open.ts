/**
 * ISA's roster, behind ADR 48's seam — **data only** (see `countdown.ts` for
 * why: a store import here closes an evaluation cycle with `gluStore`).
 *
 * The names are the seam's names, not the open registry's: everything above
 * the alias says `CLOCKS` and `resolveClock` and never learns which app it is
 * compiled for.
 */
export {
  OPEN_CLOCKS as CLOCKS,
  OPEN_CLOCK_COUNT as CLOCK_COUNT,
  DEFAULT_OPEN_CLOCK_ID as DEFAULT_CLOCK_ID,
  resolveOpenClock as resolveClock,
} from "../open/registry";
export { OPEN_CLOCK_THEME_BY_ID as CLOCK_THEME_BY_ID } from "../open/themes";
