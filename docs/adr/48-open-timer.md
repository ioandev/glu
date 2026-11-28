# ADR 48: The stopwatch — /isa counts up, and Stop is the completion

- Status: Implemented (deviations noted)
- Date: 2026-07-28

## Context

Owner brief (2026-07-27): ISA is **"basically the same functionality as glu —
but the timer can go up, and it's unknown for how long the timer is going to
run for."** Clarified in the same session: no presets and no session-end
alerts (nothing ends on its own), **but keep the ± adjustment and keep the
service worker**; a short accidental run must not paint a session dot.

ADR 46 built the substrate — one codebase, two builds, `/isa` already served.
ADR 47 built the forty open faces, live in Storybook and mounted nowhere. This
ADR is the seam that joins them and makes `/isa` a different product from
`/glu`.

The engine is already here. `ranMs` + `runningSince` + `accumulatedRanMs()`
(`gluStore.ts:379`) is a pause-aware elapsed clock that is already persisted
and is already the metric ADR 14's Todoist comments bill against — its own
comment says `total − remaining` lies. What ISA needs is not a new engine but
the removal of `endAt`, and one inversion: **the run that ends because the
user said so is the run that counted.**

## Decision

### One store, mode-gated — not a second store, not a factory

~95 % of the persisted shape and every consumer (Settings, SessionStrip,
environments, gallery, welcome gate, wake lock, time comments) is
mode-identical. Gating four actions on `IS_OPEN_TIMER` costs far less than
duplicating eight hundred lines, and it keeps one `migrate`, one `merge`.

**`TimerStatus` keeps `finished` in its union.** ISA never enters it. Removing
it from the type ripples through twelve consumers for no user-visible gain;
the honest statement is "unreachable", not "untyped". `endAt` likewise stays
in the blob and is always `null` in ISA.

The divergences, all keyed on `IS_OPEN_TIMER`:

- **`start()` / `restart()`** write `endAt: null`; everything else is
  identical (`runId` minted, `ranMs: 0`, `runningSince: now`).
- **`stop()` becomes the recorder.** ADR 05's "only `finished` counts" is a
  law about a countdown: there, stopping early means the run did not happen.
  Here there is nothing to fall short of, so Stop *is* completion. If
  `ranMs >= commentThresholdMs`, `stop()` applies `sessionPatch` with
  **`durationMs: event.ranMs`** and emits the run-end event with
  `endKind: "stopped"`; below the threshold it discards exactly as today.
- **`sessionPatch` bills `ranMs` in ISA** (`event.totalMs` is a planned
  length, which ISA does not have). One line, one branch.
- **`adjust()` has ONE meaning in ISA**, against ADR 32's two. While
  `running`/`paused`, ± shifts **elapsed**: settle
  `accumulatedRanMs(state, now) + delta`, floor at 0, write it back as
  `ranMs` with `runningSince = now`. This is the "I forgot to start it" /
  "I forgot to pause it" verb, and because `ranMs` is the billed metric, ±
  edits exactly what gets logged and recorded. **At `idle` it is a no-op**,
  and `AdjustRow` is not rendered there — ADR 37's law is that a control
  nobody can use is no control at all, not a disabled one.
- **`finish()` and `setPreset()`** get defensive `if (IS_OPEN_TIMER) return`
  guards. Nothing calls them in ISA: no `endAt` to expire, no preset row.

### The threshold gates the session, not just the comment

ADR 28's "Minimum time to log" (default 1 min) already decides whether a run
earns a Todoist comment. In ISA it decides whether the run happened at all: a
fifteen-second start/stop records no session dot and no comment. One rule,
one setting, one number the user can see — rather than a second hidden
constant that would have to be explained separately. GLU is untouched: there,
a stopped run still records nothing and a finished run always records.

### `useStopwatch`, and the tick that no longer self-transitions

`web/src/hooks/useStopwatch.ts` mirrors `useCountdown`: rAF for the display
rate, a 1 s interval and a `visibilitychange` re-sync. It returns
`{ status, elapsedMs }` from the exported `accumulatedRanMs`. Two deletions
matter: there is no `finish()` call in the loop (nothing expires), and
`accumulatedRanMs`'s `endAt` cap is inert in ISA, so a run left going
overnight elapsed overnight. That is the honest reading of a stopwatch — and
it is why the threshold, not the clock, is what protects the archive.

`settleAfterRehydrate` keeps its countdown branch and simply never fires in
ISA: a restored open run keeps running, which is what it was doing.

### The mode seam: `@mode/clocks`

One alias resolves per build to `web/src/clocks/mode/countdown.tsx` or
`mode/open.tsx`, configured in `next.config.ts` (Turbopack + webpack),
`vitest.config.ts`, `.storybook/main.ts` and `tsconfig.json`. Both modules
`satisfies ClockModeModule`, so a missing export is a compile error rather
than a runtime surprise. Each exports its roster (`CLOCKS`, `CLOCK_COUNT`,
`DEFAULT_CLOCK_ID`, `resolveClock`, `CLOCK_THEME_BY_ID`) **and a
`ClockStage`** that owns the per-frame hook and the props shape. The
countdown stage also owns `useTakeover` + `TakeoverOverlay`, moved out of
`ClockGallery`: that is what makes ADR 21's takeover *structurally* absent
from the ISA bundle rather than merely unreachable, and it keeps the single
`useCountdown` loop the takeover reads from.

`ClockGallery` keeps the swipe/flip/chevrons and stops knowing which props a
clock takes. `gluStore`, `ChromeBootstrap`, `layout.tsx` and the docs page
switch their roster imports to `@mode/clocks`.

### What ISA does not mount

- `PresetRow` (ADR 02/32) — there is no length to choose.
- The takeover (ADR 21) — a statement about time left.
- `useSessionAlerts` (ADRs 18/40/41) — nothing arrives at a scheduled moment.
  It is extracted into a GLU-only `CountdownAlerts` component (hooks cannot
  be conditional), and the alert-sound calls in `TransportControls` and
  `useTimerHotkeys` are gated with it.
- Settings' **Alerts** section, for the same reason.

**The service worker stays** (owner decision): ISA registers
`/isa/sw.js` at scope `/isa/` through a registration-only component. ADR 33's
law is restated, not weakened — notification-only, `skipWaiting` +
`notificationclick`, **no fetch handler, ever**, asserted against the source
by both suites.

### Hotkeys (ADR 06 amendment)

Keys unchanged; two meanings shift, and both shifts live in the store:
`s` / `Ctrl+C` stop **and record**, `p` pauses/resumes, `n` discards the
current run and starts a fresh one from zero — recording nothing, which is
the one way to abandon a run in an app where stopping counts.

## Options considered

- **A second store module or a store factory** — duplicates the persisted
  shape and every action for four differing transitions.
- **Removing `finished` from `TimerStatus`** — twelve consumers, no gain.
- **A separate ISA-only threshold constant** — a second number to explain;
  ADR 28's row already says exactly this in words the user chose.
- **Keeping `finish()` as ISA's recorder, called by Stop** — it would have to
  invent a `total` and would leave the app in a `finished` state ISA has no
  UI for.
- **Conditional rendering alone, no alias** — the ISA bundle would still
  contain 86 countdown designs and the takeover; dead-code elimination across
  a static import graph is not something to bet the bundle on.

## Scope

### In scope

Store mode branches + `accumulatedRanMs` export; `useStopwatch`; the
`@mode/clocks` alias and the three mode modules; `ClockGallery` split;
`AppShell`/`TimerPanel` gating incl. `CountdownAlerts` and the ISA SW
registration; Settings changes (Alerts hidden, comment preview anchor,
threshold copy); the ISA e2e suite, `E2E_APP_MODE` fixtures and the
`e2e-isa` CI job; ISA chrome-token palettes for the open roster.

### Out of scope

- Names, titles, manifest identity, manual and welcome copy — **ADR 49**.
- Compose, image matrices, SERVER.md — **ADR 50**.
- An elapsed-milestone chime or takeover (the machinery is reusable; the
  product decision was "pure stopwatch") — a future brief.
- A clock picker — the standing reopening condition.

## Implementation outline

1. `accumulatedRanMs` exported; store branches for `start`, `restart`,
   `stop`, `adjust`, `finish`, `setPreset`, `sessionPatch`.
2. `useStopwatch`, mirroring `useCountdown`'s loop minus the self-finish.
3. `ClockModeModule` type; `mode/countdown.tsx` (roster + stage + takeover),
   `mode/open.tsx` (roster + stage); the alias in the four configs; consumers
   switched. Gotcha: `vitest` and Storybook must both pin the countdown
   module, or every existing test starts rendering the wrong roster.
4. Shell gating; `CountdownAlerts`; ISA's registration-only SW component.
5. Settings: Alerts section behind the gate; preview anchored on a sample
   duration; the threshold row's copy covers sessions in ISA.
6. Chrome tokens for the open palettes (`themes.ts` reads `@mode/clocks`).
7. `E2E_APP_MODE` in `playwright.config.ts` + `e2e/fixtures.ts`; the ISA spec
   set; the `e2e-isa` job in `tests.yml`.

## Acceptance criteria

- [x] ISA counts **up** from 0:00, floor-rounded, past 60 minutes into
      `h:mm:ss`, and never enters `finished`.
- [x] Stop at or above the threshold records one session (its `durationMs` is
      the elapsed time) and enqueues one Todoist comment; Stop below it
      records neither. `n` discards without recording.
- [x] ± shifts elapsed while running or paused, floors at zero, and the
      recorded/logged time follows it; `AdjustRow` is absent at idle.
- [x] `/isa` shows no preset row, no Alerts settings section, and never
      floods a takeover; `/isa/sw.js` is registered at scope `/isa/` and its
      source contains no fetch handler.
- [x] A `glu:v2` blob planted in the profile does not enter `/isa`.
- [x] Bundle tripwires both ways: no countdown clock id (`aurora`,
      `bauhaus`, `hourglass`, `quicksilver`, `punchcard`) appears in the ISA
      build, and no open id (`cometdial`, `passes`, `elevator`, `zen`) appears
      in GLU's.
- [x] The GLU e2e suite passes **unedited** (651 tests; the webkit flakes are
      the suite's pre-existing parallel-load noise, different each run and
      green on retry and in isolation). `just web test` (480 unit + 278 × 2
      story), `just web lint`, `just web build` in both modes and
      `just web e2e-isa` (23 tests) are green.

## Deviations

- **The seam is two aliases, not one.** A single `@mode/clocks` that exported
  both the roster and the per-frame hook closed an evaluation cycle: the hook
  imports the store, and the store reads the roster at module scope, so
  whichever side lost the race saw `CLOCKS` as `undefined`. It failed the ISA
  build outright (`CLOCKS.map is not a function`). `@mode/clocks` is now
  data-only and store-free; `@mode/frame` is the hook. Both are pinned to the
  countdown module in vitest and Storybook.
- **ISA-mode store tests mock `appMode`** rather than running under a second
  vitest project. `appMode.ts` being the single reader of the env is exactly
  what makes a five-line `vi.mock` sufficient, and it keeps one test command.
- **`.next-isa` and the `e2e-isa` spec directory** are how the two suites stay
  apart; `E2E_APP_MODE` switches base path, port (3211), spec dir and the
  build the web server produces.
- **Elapsed assertions carry a tolerance.** A stopwatch measures real elapsed
  time, so a run driven by Playwright's fake clock records the few
  milliseconds of wall clock between the click and the jump. Asserting the
  exact millisecond would be asserting the harness.

## Consequences

- ADR 05's recording law is now per-mode, and ADR 28's threshold has two
  jobs. Both are amended in this session.
- `progress.ts`, `time.ts` and the store are the three files that speak both
  timers; everything else sees one.
- The takeover, the alert stack and the preset ladder become GLU-only code
  paths — they keep their tests, and ISA's suite asserts their absence.
- A run left running overnight in ISA bills overnight. Accepted: it is what a
  stopwatch does, the threshold protects the archive from the accidental
  *short* run, and the alternative (an idle cap) is a countdown by another
  name.
