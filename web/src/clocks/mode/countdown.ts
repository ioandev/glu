/**
 * GLU's roster, behind ADR 48's seam — **data only, and deliberately so.**
 *
 * This module must never import the store or a hook that does. `gluStore`
 * itself reads `CLOCKS` at module scope (to validate a persisted clock id), so
 * a store import here closes a cycle: the store would evaluate the mode
 * module, which would evaluate the store, and whichever lost the race would
 * see `CLOCKS` as `undefined`. That is not theoretical — it is exactly how the
 * first cut of this seam failed, at build time, with `CLOCKS.map is not a
 * function`.
 *
 * The per-frame half of the seam — which needs the store, and ADR 21's
 * takeover — lives next door in `@mode/frame`.
 */
export { CLOCKS, CLOCK_COUNT, DEFAULT_CLOCK_ID, resolveClock } from "../registry";
export { CLOCK_THEME_BY_ID } from "../themes";
