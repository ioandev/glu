# ADR 49: ISA has a name — the metadata, the manual and the welcome for a second app

- Status: Implemented (deviations noted)
- Date: 2026-07-28

## Context

Owner decision (2026-07-27), asked and answered directly: the two apps carry
**two names** — GLU at `/glu`, **ISA** at `/isa` — and they are **two
separately installable PWAs**. Everything in the codebase stays GLU: the repo,
the `--glu-*` tokens, the `glu-web`/`glu-api` images, the `[glu]` log prefix,
the `glu-locale` cookie. Those are internal. What the *user* reads is what
forks.

ADR 46 made the base path a build parameter and left the copy alone
deliberately; ADR 48 made the timer count up. `/isa` currently introduces
itself as "GLU — pomodoro and focus timer", offers a welcome page promising to
"pick a length", and ships a manual describing presets it does not have and
alerts it will never fire. That is not a stale document — it is a different
app's document, which is worse.

## Decision

### One name, three places it comes from

`SITE_NAME` in `web/src/lib/siteMetadata.ts` becomes `APP_NAME` from
`appMode.ts` (`"GLU"` / `"ISA"`). `SITE_TITLE` and `PAGE_META` become
**mode-selected literal tables** in the same file — two tables, side by side,
because they are copy and ADR 30's rule is that copy lives in one place. The
`opengraph-image` routes, the sitemap, the canonical links and the layout's
title template all read through, unchanged.

ISA's home title is **"ISA — an open-ended focus timer"**; its welcome card
says the thing that actually differs: you do not choose a length.

### The manual forks by chapter, not by file

Each `web/src/components/docs/content/{locale}.tsx` exports
**`buildDocs(mode)`** instead of a frozen object. Inside, the chapters that are
true of both apps are written once; the ones that differ branch:

| Chapter | GLU | ISA |
| --- | --- | --- |
| What it is | pick a length, work to zero | press start, work, stop when done |
| The timer | presets, ± trims the run | no presets, ± corrects elapsed |
| When a run counts | the clock reaches zero | you press Stop, past the minimum |
| Alerts | chime, notification, the sound library | *absent* |
| Keyboard | `s` stops (records nothing) | `s` stops **and records** |
| Clocks | `CLOCK_COUNT` designs | `CLOCK_COUNT` designs (its own 40) |

`CLOCK_COUNT` already comes from `@mode/clocks` (ADR 48), so the roster size
is right in both without a second thought — ADR 42's law paying out again.

The welcome (`WelcomeSections.tsx`) takes the same treatment, and keeps ADR
31's rule: **it states no number the manual does not.**

### Legal is one document that names both apps

Privacy and Terms are **not** forked. They are undertakings by one operator
about one service, and two nearly-identical policies is how a policy goes
stale in one of its copies. The six privacy modules gain the second path, the
`isa_*` cookie pair and the `isa:vN` blob in their inventories; the Terms name
both. Rendered at `/glu/privacy` and `/isa/privacy` alike.

### The catalog takes an `{app}` parameter

The ~20 brand-bearing strings in `web/src/locales/*.ts` (drawer title, the
"Back to GLU" link, the notification title, the About label, the footnote,
every `meta.*` entry) take `{app}` as an ICU argument rather than being
duplicated per mode. The key `backToGlu` is renamed `backToApp` — a key naming
one of two apps is a comment that lies. The provider supplies `APP_NAME`
once; nothing downstream chooses.

### Icons stay shared, for now

`web/img/favicon.svg` is an abstract clock mark with no letterform, so it is
honest for both apps. The two PWAs are already distinct by `id`, `name` and
`scope` (ADR 46 + this ADR); a distinct ISA mark is owner artwork, and the
generator (`just web icons`) is ready for it whenever it exists. The social
card's wordmark renders `APP_NAME` and its URL line renders the base path, so
both are correct today.

## Options considered

- **"GLU ISA" as a sub-brand** — the owner asked for two names; a sub-brand is
  one name with a suffix, and two home-screen icons reading "GLU …" are the
  problem the decision was meant to solve.
- **A second set of manual files (`content/isa/*.tsx`)** — six more large
  prose modules, and every shared sentence would then exist twice in six
  languages. The chapter fork keeps one copy of what is common.
- **Forked legal documents** — rejected above.
- **Per-mode duplicated catalog keys** (`gluDrawerTitle` / `isaDrawerTitle`) —
  doubles the six-language surface for a value that is one interpolation.

## Scope

### In scope

Mode-selected `SITE_NAME` / `SITE_TITLE` / `PAGE_META`; manifest identity;
social card wordmark; `buildDocs(mode)` in all six manual modules; the welcome
fork; the privacy/terms amendment in all six; `{app}` interpolation and
`backToGlu` → `backToApp` across the six catalogs; ISA metadata and welcome
e2e specs.

### Out of scope

- A distinct ISA icon or wordmark — owner artwork.
- Compose, images, SERVER.md — **ADR 50**.
- Any behaviour change: this ADR moves words only.

## Implementation outline

1. `siteMetadata.ts`: `SITE_NAME` from `APP_NAME`; two `PAGE_META` tables;
   `SITE_TITLE` per mode. Gotcha: `PAGE_META` feeds the manifest description
   too, so the ISA table must stay a *description of ISA*, not a rewording.
2. Catalog: add `{app}` to the brand-bearing keys in `en.ts`, rename
   `backToGlu`; mirror into the five translations; update the call sites to
   pass `APP_NAME`.
3. `manifest.ts`: `name`/`short_name` from `APP_NAME` (already reads
   `SITE_NAME`, so this falls out).
4. `socialCard.tsx`: wordmark `APP_NAME`, URL line `ioan.dev{BASE_PATH}`.
5. Manual: convert `en.tsx` to `buildDocs(mode)` with the six forked chapters,
   then the five translations in the same session (ADR 44's law).
6. Welcome: same fork, same session.
7. Privacy/terms: add ISA's path, cookies and blob to the inventories ×6;
   bump each `updated`.
8. e2e: ISA metadata spec (title, og:image under `/isa`, manifest identity,
   no `/isa/isa/`), ISA welcome spec, and a docs assertion that the manual
   says "Stop" rather than "reaches zero".

## Acceptance criteria

- [x] `/isa` reports title, description, `og:site_name`, card copy and
      manifest `name`/`short_name` as **ISA**; `/glu` is unchanged on all of
      them (its 653-test suite passes with one spec edit, noted below).
- [x] Both apps install side by side: distinct manifest `id` and `scope`,
      neither containing the other.
- [x] `/isa/docs` describes the stopwatch: no presets, ± as an elapsed
      correction, Stop as the completion, the minimum-time rule, no alerts,
      and its own roster size via `CLOCK_COUNT`.
- [x] `/isa/welcome` pitches the open timer and states no number the manual
      does not.
- [x] Privacy names both paths, both cookie pairs and both blob keys, in all
      six languages, each with a bumped `updated`.
- [x] Every new or changed catalog key exists in all six languages
      (`satisfies Messages`), and `locales.test.ts` proves no message lost an
      argument English renders; no `{app}` reaches a reader as literal text.
- [x] `just web test` (495 unit + 278 × 2 story), `just web lint`, both
      builds, `just web e2e` (653) and `just web e2e-isa` (30) are green.

## Deviations

- **`PAGE_META.description` interpolates `{app}` at table-build time.** The
  field is contracted to be *the sentence the page shows*, and two consumers
  take it literally — the manifest and the root layout's defaults — neither of
  which runs a formatter. Caught by the GLU metadata specs, which is exactly
  what they are for.
- **A new test the type system cannot replace**: `src/locales/locales.test.ts`
  parses every message in all five translations and asserts ICU validity plus
  argument parity with English. `satisfies Messages` proves a translation has
  every *key* and says nothing about what is inside it, which is the failure
  `{app}` made easy to hit. Its rule distinguishes a **rendered** argument
  (may never be dropped) from a plural **selector** (Chinese, with one plural
  category, legitimately drops it) — a distinction two earlier cuts of the
  test got wrong, and the reason it reads the parser's AST rather than a regex.
- **The English manual carried two bugs the Spanish pass surfaced**: a
  DataList entry written as a plain string containing `{app}` (which would
  have rendered literally), and a missing `{" "}` after the forked Sessions
  paragraph, which JSX collapsed into "…beside them.After twelve dots".
- **The legal documents' *later* generic mentions still say "GLU"** where
  "the Service" would now be truer. The *defining* sentences name both apps and
  the policy states it covers both, which is what makes the document honest at
  `/isa`; sweeping the remaining pronouns is polish across twelve files in six
  languages and is recorded in `HUMAN-TODO.md` rather than done half-way.
- **`e2e-isa/` joined the two ESLint overrides** the `e2e/` directory already
  had (Playwright's `use` callback, and test-built RegExps).
- **One ISA metadata assertion is page-driven, not request-driven**: next-intl
  serialises the whole catalog into the payload, so a grep of the raw HTML
  finds GLU's unused strings on a page that never renders them.

## Consequences

- The manual is now a function of the build. Its ×6 law gains a second clause:
  an edit to a *shared* chapter must be read in both modes before it ships.
- `PAGE_META` doubles; the descriptions are the SEO surface for two different
  apps and will drift apart deliberately.
- One legal document covers two apps, so a change to either app's data
  handling is a change to the same six files — which is the point.
