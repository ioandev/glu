# ADR 47: The fourth clock set — forty open faces, drawn against nothing but elapsed

- Status: Implemented (deviations noted)
- Date: 2026-07-28

## Context

Owner brief (2026-07-27): ISA's designs are **"the last file from `Pomodoro
timer design concepts (3).zip`"** — the archive's fourth sheet,
`Pomodoro Timers 4.dc.html`, forty concepts `1a`–`1an`. Where ADR 45's sheet
pretended to count up and was re-pointed at a countdown, this sheet is the
real thing: every card is **open-ended**. The copy says so — AND COUNTING,
NO FINISH LINE · JUST FLOW, STILL GOING, UNTIL YOU SAY STOP — and the
geometry says so harder: nothing on the sheet fills toward a total, because
there isn't one. The motifs are loops (a ring that laps every minute, moon
phases that keep cycling, a coil that rewinds every five), accumulations (a
pebble a minute, a token per five, floors of focus), and live presences (a
neon OPEN sign, a VU needle, a bare blinking colon).

These faces are for ISA (ADR 46), whose timer counts up with no known end
(ADR 48). They cannot implement `ClockProps`: its contract *is* the
denominator ("a ring cannot draw an arc from `remaining` alone" — ADR 07),
and an open run has no denominator to give.

## Decision

**Implement all forty as a second roster with its own props contract. The
readout is elapsed time — on this roster that is the truth, not the lie
ADR 45 had to rewrite.** ADR 45's law ("the readout is the countdown")
remains the law *of the countdown roster*; it was never a claim about a
stopwatch. What carries over unchanged is the deeper rule: the digits tell
the truth about the timer, and no label may contradict them.

### The contract

- `OpenClockProps` in `clocks/types.ts`: `{ elapsedMs, session, showSession,
  state, accent? }`. **No `totalMs`, deliberately absent rather than
  optional** — an optional total is a field forty designs must remember not
  to read, which is the exact bug class `clockProgress` exists to kill.
  `OpenClockDefinition` mirrors `ClockDefinition` minus `showsTotal`
  (nothing can show what does not exist).
- `openClockProgress(elapsedMs)` joins `clocks/progress.ts` — the one home of
  fill/denominator law, so no `open/progress.ts`. It returns: `time` (grows
  `0:00` → `59:59` → `1:00:00`, **floor-rounded, unclamped**), `minutes` /
  `seconds` (the split digits: total whole minutes, and zero-padded seconds
  within the minute), `elapsedSeconds` / `elapsedMinutes` (floor), and three
  **cyclic fractions** — `secondFraction`, `minuteFraction`, `hourFraction`
  (`elapsed % cycle ÷ cycle`, continuous in milliseconds). The cyclic
  fraction is this sheet's substitute for a denominator: a loop is a
  denominator the design brings with it.
- `unitsElapsed(elapsedSeconds, unitSeconds, max?)` is `unitCount`'s open
  twin: how many pebbles/tokens/floors have been earned, floored, capped so
  a marathon does not draw off the card (ADR 07's ceiling, same reasoning).
- `lib/time.ts` gains `formatElapsed` / `elapsedWholeSeconds`:
  **floor**-rounded (ceiling would show `0:01` the instant you press Start —
  ADR 02's rule, mirrored) and **uncapped** (`MAX_DISPLAY_SECONDS` is a
  countdown law: the ladder ends at 99 minutes, an open run doesn't).
  `formatMmSs` and `remainingSeconds` are untouched.

### Where they live

`web/src/clocks/open/designs/*.tsx` + `open/registry.ts` +
`open/designs.module.css`. Separate directory, separate registry, and the two
never share an import scope — which is why the **seventeen** name collisions
with the countdown roster (Sweep, SplitFlap, Odometer, Tally, Laps,
Broadside, Pulse, Waveform, Log, Neon, Chip, Lunar, Tempo, Words, Arcade,
Dominoes, Comet) cost nothing and are kept: renaming Sweep-the-stopwatch to
avoid Sweep-the-countdown would falsify the sheet for a clash that cannot
occur. Ids are unique **within** the open registry (the registries are
different apps with different blobs; revisit only if a cross-mode picker ever
exists). `DEFAULT_CLOCK_ID` for the open roster: `"sweep"`, sheet position
1a, same rule as Halo. ADR 42's law extends: the open roster's size is
`OPEN_CLOCK_COUNT = OPEN_CLOCKS.length` and is never written down.

### The designs

Same module contract as ADRs 07/42/45: one module per design, a
`{ light, dark }` palette, `ClockFrame`, `cqmin`, `--clk-*` colour only, pure
in its props — **and no CSS animations**: Pulse's beat, Breath's cycle and
Rotor's turn all derive from the cyclic fractions, so a paused timer freezes
the artwork for free and the purity test stays honest.

| # | Id | Name | Native | Session | The idea |
| --- | --- | --- | --- | --- | --- |
| 1a | `sweep` | Sweep | light | ✓ | A ring hand that laps every minute |
| 1b | `chrono` | Chrono | dark | — | Two hands: seconds sweep, minutes creep |
| 1c | `splitflap` | SplitFlap | light | — | Departure-board digits, elapsed |
| 1d | `odometer` | Odometer | dark | — | Total seconds on rolling drums |
| 1e | `tally` | Tally | light | — | A wall of minute marks, scored in fives |
| 1f | `pebbles` | Pebbles | light | ✓ | A pebble gathered per minute |
| 1g | `laps` | Laps | dark | ✓ | An orbit dot; each lap is a minute |
| 1h | `broadside` | Broadside | dark | — | MIN and SEC stacked at poster scale |
| 1i | `pulse` | Pulse | dark | — | A heartbeat that beats each second |
| 1j | `waveform` | Waveform | dark | ✓ | A rolling window of the last minute |
| 1k | `log` | Log | dark | — | A journal appending a line a minute |
| 1l | `neon` | Neon | dark | — | An OPEN sign with no closing time |
| 1m | `chip` | Chip | light | — | A live pill: dot + elapsed |
| 1n | `breath` | Breath | light | — | A circle inflating on an 8 s cycle |
| 1o | `lunar` | Lunar | dark | — | Moon phases cycling, still waxing |
| 1p | `diurnal` | Diurnal | dark | ✓ | A sky drifting through the hour |
| 1q | `tempo` | Tempo | light | — | A metronome counting beats |
| 1r | `rotor` | Rotor | light | — | Blades that keep turning |
| 1s | `pace` | Pace | dark | ✓ | Mental steps at a steady cadence |
| 1t | `distance` | Distance | light | ✓ | Kilometres of thought travelled |
| 1u | `rings` | Rings | light | — | A tree ring per ten minutes |
| 1v | `wax` | Wax | dark | — | A candle pooling upward |
| 1w | `tokens` | Tokens | dark | ✓ | A token earned per five minutes |
| 1x | `words` | Words | dark | — | The elapsed time, plain spoken |
| 1y | `ticker` | Ticker | light | — | Seconds streaming past a gate |
| 1z | `elevator` | Elevator | dark | — | A floor per minute, no roof |
| 1aa | `arcade` | Arcade | dark | ✓ | Hi-score mode, no game over |
| 1ab | `binary` | Binary | dark | — | The elapsed seconds in base 2 |
| 1ac | `echo` | Echo | dark | — | A ripple every ten seconds |
| 1ad | `line` | Line | light | — | A transit line; a station per 5 min |
| 1ae | `dominoes` | Dominoes | light | — | A chain tipping, never ending |
| 1af | `coil` | Coil | light | — | A spiral winding, rewound each 5 min |
| 1ag | `constellation` | Constellation | dark | ✓ | A star placed per minute |
| 1ah | `deck` | Deck | light | — | Minutes dealt onto a stack |
| 1ai | `passes` | Passes | dark | — | A grid repainting, pass by pass |
| 1aj | `cometdial` | Comet dial | dark | — | A second-hand trail, round and round |
| 1ak | `vu` | VU | light | ✓ | A needle that stays busy |
| 1al | `blink` | Blink | dark | — | A bare colon, pulsing |
| 1am | `zen` | Zen | light | — | Almost nothing: there is only the work |
| 1an | `comet` | Comet | dark | ✓ | An endless orbit, lap by lap |

### Copy

Every rendered word goes through the `clock` catalog namespace with ICU
params where a number rides along (Log's pattern, ADR 44) — the sheet's
open-ended labels (AND COUNTING, STILL GOING, UNTIL YOU SAY STOP) are kept,
translated six ways, because on this roster they are true. Words spells its
numbers through `wordsNumbers.ts`, shared with the countdown roster — it is
per-locale *rules* and no more countdown-shaped than an integer is.

### Storybook-only until ADR 48

A deliberate deviation from ADR 42/45's wire-immediately pattern, stated
here: the app that mounts this roster does not exist until ADR 48 lands the
mode seam. Until then the designs are reachable in Storybook (`Clocks/Open`),
tested by their own completeness/purity/palette suite, and nothing imports
`open/registry.ts` from app code.

## Options considered

- **One `ClockProps` with optional `totalMs`** — rejected above; the absent
  field is the contract.
- **Prefixed ids (`open-sweep`)** — rejected: the namespaces never meet, and
  the prefix would leak into blobs and picker URLs forever for a collision
  that cannot happen.
- **CSS keyframe animation for the loop motifs** — rejected: it keeps moving
  while paused, escapes the purity test, and puts a second clock (the CSS
  timeline) beside the real one.
- **A second progress module under `open/`** — rejected: `progress.ts` being
  the single home of fill law is a standing constraint (ADR 45).

## Scope

### In scope

- Types, progress helpers, formatter additions; 40 design modules;
  `open/registry.ts`; `open/designs.module.css`; `OpenClocks.stories.tsx`;
  the open completeness/palette/purity test suite; new `clock` catalog keys
  in all six locales.

### Out of scope

- Mounting the roster in the app, the mode seam, `useStopwatch` — **ADR 48**.
- Chrome-token palettes for the open roster (`themes.ts` / the bootstrap
  allowlist) — lands with the seam in **ADR 48**, where the ISA build starts
  reading a roster at all.
- A clock picker (the standing reopening condition, now at 126 designs
  across the two rosters — louder still).

## Implementation outline

1. `OpenClockProps` / `OpenClockDefinition` in `types.ts`;
   `openClockProgress` + `unitsElapsed` in `progress.ts`; `formatElapsed` +
   `elapsedWholeSeconds` in `lib/time.ts`. Unit tests for the growth
   boundaries (59:59 → 1:00:00), floor rounding and cycle wrap.
2. The forty modules, ported card-by-card from the sheet with the ADR 45
   pipeline: palette lifted from the card, geometry from the driver maths,
   labels to catalog keys. Gotchas from the previous three sheets: darken
   light-scheme greys to clear 4.5:1 on the card; readouts never ride a
   blend mode; scatter (Constellation) uses `designs/noise.ts`'s hash, not
   `Math.random()`.
3. `open/registry.ts` in sheet order; `OpenClocks.stories.tsx` with an
   `elapsedMs` range control (0 → 3 h, 100 ms step — sub-second, same reason
   as ADR 07's control) and the roster grid.
4. The open test suite mirroring `clocks.test.tsx`: completeness against
   `open/designs/`, palette shape, both-scheme render at telling instants
   (0, mid-minute, the hour boundary), purity (identical markup twice, no
   `Date.now`), formatter-output presence.
5. Catalog keys ×6, same session (ADR 44's law).

## Acceptance criteria

- [x] All forty designs render across elapsed instants (0 s, 12:34, 59:59,
      1:00:00, 3 h) without throwing, in both schemes, and are pure
      (identical markup twice; no design source references `Date.now`,
      `new Date` or `Math.random`).
- [x] **Every design's digits are elapsed time** via `openClockProgress` —
      no design computes its own formatting, none reads `clockProgress`
      (a source grep in the suite enforces both).
- [x] Each has its own module, palette and Storybook entry under
      `Clocks/Open`; the completeness test registers every module exactly
      once; no literal count of designs exists anywhere (ADR 42).
- [x] The story a11y pass and both scheme runs are green over every new
      palette (278 story tests × light and dark).
- [x] New catalog keys exist in all six locales (`satisfies Messages` is the
      enforcement) and no design renders a hardcoded English word.
- [x] `just web test` (463 unit + 278 × 2 story), `just web lint`,
      `just web build` and `just web build-storybook` are green.

## Deviations

- **Eight `nativeScheme` rows in this ADR's table were wrong** and are
  corrected above: SplitFlap, VU, Ticker and Distance are drawn light;
  Broadside, Blink, Pace, Tokens, Words and Elevator are drawn dark. The
  field means "the scheme the mockup was drawn in", so each card's own
  palette was lifted into its actual scheme and the opposite scheme designed
  fresh. Caught by three of the four porting passes independently, against
  the cards' own background colours.
- **`.next-isa` joined the ESLint ignore list.** ADR 46's per-mode dist dir
  is generated output; `eslint-config-next` only knows the default name, so
  a stale ISA build made `just web lint` fail with 445 errors in bundles.
- **Neon's light accent darkened** `#b81f7d` → `#9d1769`: the sign's own
  glow blends its backdrop to ~`#ebcde1`, against which the sheet's pink
  measured 4.06:1. The same treatment ADR 45 recorded for twenty-four greys.
- **Two sheet-driver bugs were not reproduced.** Tempo's pendulum formula is
  zero at every whole second (it swings only between ticks); the intended
  2-second sine swing ships instead. Blink's `mm` field wraps at the hour on
  the sheet, which would make the digits lie the moment a run passes 60
  minutes; it shows total minutes.
- **Designs that draw an unbounded pile bound it**: Tally, Pebbles, Tokens,
  Constellation, Deck, Dominoes, Rings and Passes each cap or roll their
  units (mostly at the card's own drawn ceiling), the way ADR 45 capped
  Tally and Punchcard. Rendered *numbers* stay uncapped — a floor count, a
  lap number and a star count are copy, not layout.
- **Pebbles gained a small readout** the card lacks, so the roster-wide
  "shows the shared formatter's output" test has something to see on it.
- **Ticker gained two accent gate bars**, the one invented element on the
  sheet, to give the streaming numbers an edge to pass.
- **`classes.svgFill` does not exist** in `clock.module.css` (it lives in
  the countdown sheet's own module); the exemplar's use of it was a silent
  no-op and is now an inline style.

## Consequences

- The repo now holds **two** rosters and two props contracts; the mode seam
  (ADR 48) is what keeps a build from ever bundling both.
- `progress.ts` speaks both languages — remaining-over-total and
  elapsed-mod-cycle — and remains the only file allowed to.
- The `clock` catalog namespace roughly doubles; every future design keeps
  paying the six-locale price at authoring time, which is the point.
- Storybook carries 126 design stories; the story test matrix grows
  accordingly (accepted: it is the only automated eye on this sheet until
  ADR 48).
