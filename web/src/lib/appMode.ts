/**
 * Which app this build is (ADR 46). GLU ships two apps from one codebase —
 * the countdown at `/glu` and ISA, the open-ended timer, at `/isa` — and the
 * choice is a **build-time** fact: Next inlines `NEXT_PUBLIC_*` into every
 * compilation, so each constant below folds to a literal and mode branches
 * dead-code-eliminate.
 *
 * This module is the **only** reader of `NEXT_PUBLIC_APP_MODE`. The one
 * exception is `next.config.ts`, which runs before any bundling exists and
 * cannot import from `src/` — it carries a two-line mirror of `APP_BASE_PATH`
 * marked with a lockstep comment. Everything else derives from here.
 *
 * The unset default **must stay `glu`**: an image built with no env is the
 * pre-ADR-46 image, byte for byte.
 */

export type AppMode = "glu" | "isa";

// A full static property access, deliberately — destructuring process.env or
// indexing it dynamically defeats Next's inliner and the branch folding above.
export const APP_MODE: AppMode = process.env.NEXT_PUBLIC_APP_MODE === "isa" ? "isa" : "glu";

/** ISA's timer counts up with no known end (ADR 48 consumes this). */
export const IS_OPEN_TIMER = APP_MODE === "isa";

/** The subpath this build lives under — the parameter ADR 01's constant became. */
export const APP_BASE_PATH = IS_OPEN_TIMER ? "/isa" : "/glu";

/** The user-facing name (ADR 49 consumes this; plumbing never does). */
export const APP_NAME = IS_OPEN_TIMER ? "ISA" : "GLU";

/**
 * The localStorage namespace: `glu:vN` / `isa:vN`. localStorage is
 * origin-scoped, not path-scoped, so the prefix is what keeps a month of GLU
 * history from leaking into ISA's welcome gate — and vice versa (ADR 46).
 */
export const BLOB_PREFIX = APP_MODE;
