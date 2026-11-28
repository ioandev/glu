# ADR 46: The second door — app mode, and the base path that stops being a constant

- Status: Implemented (deviations noted)
- Date: 2026-07-28

## Context

Owner brief (2026-07-27): **"I have an idea of another project called `isa`,
which is very similar to this one. I want basically the same functionality as
glu — but the timer can go up, and it's unknown for how long the timer is going
to run for. The biggest pain is that this project gets delivered at `/glu` and
I will want it to be delivered at `/isa` as well."** Clarified in the same
session: ISA **colives** with GLU — same repo, same codebase, same origin, same
compose project, both live at once; the two apps carry **two names** (GLU at
`/glu`, ISA at `/isa`); and the owner wants **the same containers wherever
possible**, not a duplicated set.

The product change — the count-up timer, its 40-design sheet, its copy — is
ADRs 47–49; delivery is ADR 50. This ADR is the substrate they all stand on:
today `/glu` is a *constant*, written into `basePath` (ADR 01), the API mount
(ADR 11), the cookies (ADR 11), the blob key (ADRs 02/05), the manifest
(ADR 04), the service worker (ADR 33) and the metadata base (ADR 30). Every
one of those has to become a *parameter* before a second door can exist.

Exploration found the constant is well-contained: **eight** runtime constants
govern the prefix (`web/next.config.ts`, `web/src/lib/siteMetadata.ts`,
`web/src/lib/api.ts`, `web/src/app/manifest.ts`,
`web/src/hooks/useSessionAlerts.ts`, `web/public/sw.js`,
`backend/config.ts`, `backend/session.ts`), plus the blob key scheme, which
lives twice (`web/src/store/storage.ts` and the inline bootstrap script in
`web/src/chrome/ChromeBootstrap.tsx` — which also duplicates the version
bound).

**After this ADR, `/isa` serves the countdown app.** That is deliberate: it
makes the plumbing verifiable on its own, with the entire existing test suite
as the regression harness.

## Decision

### Web: the mode is a build-time fact with one reader

**We will** introduce `NEXT_PUBLIC_APP_MODE` (`glu` default | `isa`) and a new
module `web/src/lib/appMode.ts` that is the **only** file allowed to read it:

```ts
export type AppMode = "glu" | "isa";
export const APP_MODE: AppMode = process.env.NEXT_PUBLIC_APP_MODE === "isa" ? "isa" : "glu";
export const IS_OPEN_TIMER = APP_MODE === "isa";      // consumed from ADR 48 on
export const APP_BASE_PATH = IS_OPEN_TIMER ? "/isa" : "/glu";
export const APP_NAME = IS_OPEN_TIMER ? "ISA" : "GLU"; // consumed from ADR 49 on
export const BLOB_PREFIX = APP_MODE;
```

Next inlines `NEXT_PUBLIC_*` into every compilation at build time, so these are
compile-time literals and mode branches fold. The unset default **must** remain
`glu`: an image built with no env is today's image.

- `web/next.config.ts` — `basePath` reads the same env with the same
  two-line rule. It cannot import `appMode.ts` (the config runs before any
  bundling exists), so this is the **one accepted duplication**, marked with a
  lockstep comment on both sides. The dev rewrite destination becomes
  `${GLU_DEV_API_URL ?? "http://localhost:4000"}${basePath}/api/:path*`.
- `web/src/lib/siteMetadata.ts` — `BASE_PATH` imports `APP_BASE_PATH`;
  `METADATA_BASE` and every `absoluteUrl()` follow. `SITE_NAME`/titles stay
  "GLU" — identity is ADR 49, not plumbing.
- `web/src/lib/api.ts` — `API_BASE = \`${APP_BASE_PATH}/api\``.
- `web/src/app/manifest.ts` — `id`/`start_url`/`scope` derive from
  `APP_BASE_PATH` (same no-trailing-slash law). Name stays "GLU" until ADR 49.
- `web/src/app/healthz/route.ts` — body gains `mode: APP_MODE` (existing
  consumers check `ok` only).
- `web/src/hooks/useSessionAlerts.ts` — `ALERT_WORKER_URL`/`ALERT_WORKER_SCOPE`
  derive from `APP_BASE_PATH`. The hook itself stays mounted everywhere until
  ADR 48 decides who mounts what.

### The blob key: `isa:v2`, and the bootstrap stops keeping its own copy

**We will** parameterize `web/src/store/storage.ts`:
`blobKey = (v) => \`${BLOB_PREFIX}:v${v}\``. ISA starts at **`isa:v2`, not
`isa:v1`** — the schema *is* GLU's v2 schema, and sharing
`CURRENT_BLOB_VERSION` keeps one `migrate`, one `merge`, one `enteredBefore()`
(ADR 31's gate is per-app for free, because the blobs are distinct). A `glu:*`
key can never be read at `/isa`: the prefix differs, so a month of GLU history
never leaks into ISA's welcome gate, and vice versa.

The inline script in `ChromeBootstrap.tsx` currently hardcodes both the key
scheme (`'glu:v'+i`) and the version bound (`i=2`). **We will** interpolate
`BLOB_PREFIX` *and* `CURRENT_BLOB_VERSION` into the template, killing both
duplications rather than parameterizing one and leaving the other to drift.

### The service worker file learns its scope

`web/public/sw.js` hardcodes `/glu` twice (the client-match prefix and the
`openWindow` target). A static asset gets no basePath machinery, but it does
get `self.registration.scope`. **We will** derive both from the scope, so the
one file serves both apps:

```js
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
```

Everything else about ADR 33 stands: notification-only, `skipWaiting` +
`notificationclick`, **no fetch handler ever**, e2e asserts it against the
source.

### Backend: one process, two mounts, and the mount is not the secret

**We will** refactor `backend/` so `createApp` mounts the same router set
twice: at `/glu/api` with the existing `TODOIST_CLIENT_ID` /
`TODOIST_CLIENT_SECRET` / `TODOIST_VERIFICATION_TOKEN`, and at `/isa/api` with
`ISA_TODOIST_CLIENT_ID` / `ISA_TODOIST_CLIENT_SECRET` /
`ISA_TODOIST_VERIFICATION_TOKEN`. **Both mounts exist unconditionally.**
Gating `/isa/api` on its credentials was considered and rejected: ADR 11's
`isConfigured` contract already defines the credential-less state as a *clean
logged-out surface, not an error*, which is exactly right — dev needs no
ISA registration to serve the mount, and deploy ordering (ADR 50 before the
Todoist app exists) stops mattering.

Per-mount, derived from the mount's base path — never written twice:

- cookies: `glu_todoist`/`glu_oauth_state` at `Path=/glu`;
  `isa_todoist`/`isa_oauth_state` at `Path=/isa`,
- `redirectUri` → `${origin}${basePath}/api/auth/todoist/callback`,
- `appUrl` → `${origin}${basePath}`,
- healthz → `{ ok: true, service: "glu-api", basePath }`,
- rate-limit buckets: each mount builds its own limiter instances. A client
  using both apps gets two apps' worth of budget — that is per-app fairness,
  the same answer two containers would give, and ADR 24's table stays the
  per-app contract.

Shared, on purpose: **one `SESSION_SECRET`** (the cookies already differ by
name, path and contents), `PUBLIC_ORIGIN`, the port, `trust proxy`, the
security headers, and the `[glu]` log prefix — the repo is glu; `basePath`
in the healthz body is the disambiguator.

### One web image that can start as either app

`basePath` is baked into a Next build, so one *server* cannot answer both
prefixes. **We will** keep ADR 16's two-image law by making `web/Dockerfile`
build **both** modes into one image — two `next build` passes, two standalone
trees (`/app/glu`, `/app/isa`) — with a runtime `APP_MODE` env (default `glu`)
selecting which server starts. The healthcheck probes
`/${APP_MODE}/healthz`. An image run with no env is today's container.

### Dev workflow

`just web dev` unchanged (`:3000/glu`). New: `just web dev-isa` (`:3100/isa`,
`NEXT_PUBLIC_APP_MODE=isa`), and a root `dev-isa` that fans out. The backend
needs no `dev-isa` — one dev process already serves both mounts. Gotcha worth
writing down: the two web dev servers share `.next/`, so run them one at a
time; the recipes say so.

## Options considered

- **Fork the repo** — ~480 brand strings across six locales plus a second ADR
  board; the owner's "it will still be called glu" closed it.
- **Runtime basePath on one web server** — Next bakes `basePath` into the
  build (routes-manifest, asset URLs); not a thing that exists.
- **Two api containers with a `BASE_PATH` env each** — works, and survives as
  ADR 50's documented fallback, but the owner asked for one container and
  Express mounts a router twice natively.
- **Gate the `/isa/api` mount on ISA credentials** — rejected above; the
  clean logged-out contract is older and better.
- **`isa:v1` as a fresh blob version** — rejected: same schema, and a second
  version ladder means two `migrate` functions that must never drift.

## Scope

### In scope

- `web/src/lib/appMode.ts`; env-driven `basePath` + dev rewrite; the derived
  constants in `siteMetadata.ts`, `api.ts`, `manifest.ts`, `healthz/route.ts`,
  `useSessionAlerts.ts`; scope-derived `sw.js`.
- Blob-prefix parameterization: `storage.ts`, `ChromeBootstrap.tsx`.
- Backend dual-mount: `config.ts` (per-app config), `session.ts` (derived
  cookie names/paths), `app.ts` (two mounts), `authRoutes`/`todoistRoutes`
  taking the per-app config; tests for the second mount.
- `web/Dockerfile` dual-build + `APP_MODE` entrypoint; `dev-isa` recipes.

### Out of scope

- Any product difference at `/isa` (count-up store, mode seam, roster) —
  **ADR 48**; the 40 designs — **ADR 47**; names, manifest identity, copy —
  **ADR 49**; compose, CI matrices, SERVER.md, the second Todoist app —
  **ADR 50**.
- An `E2E_APP_MODE` Playwright axis — lands with the ISA suite in ADR 48.
- Moving `useSessionAlerts`'s registration logic — ADR 48 decides who mounts
  the SW in ISA.

## Implementation outline

1. **`appMode.ts`**, then `next.config.ts` (env `basePath` + lockstep comment
   + mode-aware dev rewrite). Gotcha: only ever read
   `process.env.NEXT_PUBLIC_APP_MODE` as a full static property access —
   destructuring or dynamic access defeats the inliner.
2. **Web constants**: `siteMetadata.ts`, `api.ts`, `manifest.ts`,
   `healthz/route.ts`, `useSessionAlerts.ts` derive from `APP_BASE_PATH`.
3. **Blob**: `storage.ts` takes `BLOB_PREFIX`; `ChromeBootstrap.tsx`
   interpolates prefix *and* `CURRENT_BLOB_VERSION` into the inline script.
4. **`sw.js`**: scope-derived base; keep the `includeUncontrolled` comment and
   the no-fetch-handler law header intact.
5. **Backend**: `config.ts` grows a per-app shape (base path + credentials
   triple) with `readConfig` returning both apps; `session.ts` derives cookie
   names/path from the app's base path (the exported `glu` constants stay, as
   the default-app values, so existing unit tests don't move);
   `app.ts` builds the router set per app and mounts twice; `appUrl` /
   `redirectUri` become per-app. Gotcha: the JSON 404 tail and the error
   handler stay app-level — they must cover both mounts once, not per mount.
6. **Tests**: backend — both mounts' healthz, cookie names/paths, redirect
   URIs, credential-less `/isa/api` status. Web — the existing suites are the
   acceptance harness and must pass **unedited**.
7. **`web/Dockerfile`**: two build passes, two standalone trees, entrypoint
   selects on `APP_MODE`, healthcheck follows it. Gotcha: `ENV` in the
   runtime stage as well as `ARG` in the build stage, or the healthcheck and
   the server disagree.
8. **Justfiles**: `web dev-isa` (port 3100), root `dev-isa`.

## Acceptance criteria

- [x] `just test`, `just web e2e` and `just backend test` pass on the default
      build **with zero edits to existing specs** — one named exception: the
      healthz exact-body assertions, which this ADR's Decision changes by
      adding the `mode`/`basePath` fields. (Web: 236 unit, 653 e2e — one
      pre-existing webkit flake, green on retry. Backend: 151, of which 7 are
      the new dual-mount specs.)
- [x] Default web build is behaviorally unchanged: serves `/glu`, writes
      `glu:v2`, registers `/glu/sw.js` at scope `/glu/`, healthz says
      `{ ok, service: "glu-web", mode: "glu" }`.
- [x] `NEXT_PUBLIC_APP_MODE=isa` build serves the (still-countdown) app at
      `/isa`: healthz `mode: "isa"`, blob at `isa:v2`, SW served at
      `/isa/sw.js`, manifest `id`/`start_url`/`scope` under `/isa`, page
      assets load, zero `/glu` asset URLs in the served HTML.
- [x] One backend process answers `GET /glu/api/healthz` **and**
      `GET /isa/api/healthz`; `/isa/api/auth/todoist/login` sets
      `isa_oauth_state; Path=/isa`; with no ISA credentials,
      `/isa/api/auth/todoist/status` reports the clean logged-out shape.
      (All pinned by `backend/dualMount.test.ts`.)
- [x] The two mounts' redirect URIs differ only in the base path segment.
- [x] `docker build web/` produces one image: run plain → `/glu` healthz
      answers `mode: "glu"`; run with `-e APP_MODE=isa` → `mode: "isa"`.
      (Verified in-container with the HEALTHCHECK's own command; the host-port
      probe on this dev box fails for rootless-podman reasons unrelated to the
      image.)
- [x] `grep -rn '"/glu"' web/src` finds only `appMode.ts` and the
      `next.config.ts` mirror (plus prose/comments, and existing tests/stories
      that assert the default build's derived values).

## Deviations

- **Per-mode `distDir`** (`.next` / `.next-isa`), not a shared `.next`. The
  first isa build over a glu `.next` reused cached artifacts and emitted a
  hybrid page referencing both `/glu/_next` and `/isa/_next` — silently, with
  a 404ing healthz. Distinct dist dirs make the stale-cache state impossible
  and let both builds coexist locally; `next start` must carry the same
  `NEXT_PUBLIC_APP_MODE` as the build it serves (`just web start-isa`).
- **`build-isa` / `start-isa` recipes** were added alongside `dev-isa` — the
  acceptance criteria need a served isa production build, and an env-prefixed
  one-liner is exactly the kind of incantation a justfile exists to hold.

## Consequences

- Every later ADR gets the mode for one import: 48's store gating, 49's
  naming and 50's delivery all read `appMode.ts` and nothing else.
- The mode is a **build axis**: CI must eventually build and test both modes
  (the ISA e2e job lands in ADR 48, the image matrix question in ADR 50).
  Until then the ISA build is verified by hand per the criteria above.
- `next.config.ts` and `appMode.ts` hold the same two-line rule and can
  drift; the lockstep comments and the healthz `mode` assertion are the
  tripwires we accept for not being able to share code with the config file.
- The backend's per-mount limiter buckets mean a shared-IP client of both
  apps holds two budgets. Accepted: it matches the two-container world and
  per-app fairness.
- The web image roughly doubles its build time (two `next build` passes).
  Accepted trade for keeping ADR 16's two-image law under an owner
  requirement of "same containers".
