# ADR 50: The third container — publishing and deploying /isa

- Status: Implemented (deviations noted)
- Date: 2026-07-28

## Context

ADRs 46–49 built ISA: it has a base path, a roster, a stopwatch and a name,
and both builds come out of one repo. What it does not have is a way to be
reached. `ioan.dev/isa` currently 404s, because nothing on the box answers for
that prefix.

The owner's constraint (2026-07-27) was explicit: **the same containers
wherever possible**, not a second stack. ADR 46 already split that question in
two and answered half of it — the api tier serves both mounts from **one**
container, and the web tier ships **one image** carrying both builds because
`basePath` is baked at build time. What remains is the runtime shape: how many
containers run, and how the proxy routes to them.

The deploy itself is out of band. `publish.yml` builds and pushes; the box is
updated by hand (`docker compose pull && up -d` in `/srv/glu`, with the real
compose file living in the private `server-2` repo). This repo's
`deploy/docker-compose.example.yml` is the documented shape that file mirrors.

## Decision

### Two images, three app containers

| Container | Image | Serves |
| --- | --- | --- |
| `web` | `ghcr.io/ioandev/glu-web` | `/glu` |
| `web-isa` | `ghcr.io/ioandev/glu-web` (`APP_MODE=isa`) | `/isa` |
| `api` | `ghcr.io/ioandev/glu-api` | `/glu/api` **and** `/isa/api` |

**The publish matrix does not change.** Still `web` and `api`, still two
manifests, still `GLU_TAG` pinning everything — one repo, one release train,
and a tag that means "these two images were built and tested together". The
ISA web server is the same image with a different env, so it can never be a
different version from GLU's.

CI needs no change either: `ci.yml` and `security.yml` build the web image
once, and that build now covers both modes by construction (ADR 46's
dual-build Dockerfile). Trivy scans one image and has scanned both apps.

### Routing: one api container, two prefixes

nginx-proxy's `VIRTUAL_PATH` is single-valued, so the dual-mount api needs
`VIRTUAL_HOST_MULTIPORTS`, which is the only form that maps several paths to
one container:

```yaml
VIRTUAL_HOST_MULTIPORTS: |-
  ioan.dev:
    "/glu/api":
      port: 4000
    "/isa/api":
      port: 4000
```

It replaces `VIRTUAL_HOST` / `VIRTUAL_PATH` / `VIRTUAL_PORT` on that service —
mixing the two forms is what the upstream docs warn against.

**This is the least-travelled piece of the chain**, and it cannot be verified
from this repo: it is nginx-proxy's own template behaviour on a running box.
So the fallback is written down beside it, ready to use unchanged: **a second
api container from the same image**, `BASE_PATH=/isa`, `VIRTUAL_PATH:
/isa/api` — four containers instead of three, and the api tier stops being
literally one container while remaining one image. ADR 46's per-app config
already supports both shapes without a code change, which is what makes this
a deploy decision rather than an architectural one.

Longest-prefix-wins still does the rest: `/glu/api` beats `/glu`, `/isa/api`
beats `/isa`, and `/isa` and `/glu` do not contain each other.

### Secrets: one file, `ISA_`-prefixed

`/srv/glu/.env` gains `ISA_TODOIST_CLIENT_ID`, `ISA_TODOIST_CLIENT_SECRET` and
optionally `ISA_TODOIST_VERIFICATION_TOKEN`, mapped into the api service in
the compose file. One secrets file, and the mapping is visible where the
service is defined rather than hidden in a second `env_file`.

**A second Todoist app registration is required** and is a human step: a
registration holds exactly one redirect URI, and ISA's is
`https://ioan.dev/isa/api/auth/todoist/callback`. `SESSION_SECRET`,
`PUBLIC_ORIGIN` and `ACME_EMAIL` stay shared — the cookies already differ by
name, path and contents (ADR 46), so a second sealing key would buy nothing.

Until that registration exists, `/isa`'s Todoist surface is a clean logged-out
state (ADR 11's contract, restated in ADR 46) — the deploy does not wait on it.

## Options considered

- **A second api container from the start** — simpler and certain, but it is
  the thing the owner asked to avoid; kept as the documented fallback.
- **A third image (`glu-web-isa`)** — a second thing to publish, tag and
  scan, for a build that differs by one env var. Rejected in ADR 46 when the
  Dockerfile learned to carry both.
- **Separate `.env` files per app** — two files to keep in sync on the box,
  and the compose file stops showing which app gets which secret.
- **A `/srv/isa` deploy directory** — two compose projects means two proxy
  networks to reconcile; one project keeps nginx-proxy's discovery trivial.

## Scope

### In scope

`deploy/docker-compose.example.yml` (the `web-isa` service, the api's
multiports routing and `ISA_` env), `deploy/.env.example`, `deploy/SERVER.md`,
`HUMAN-TODO.md`, and the CLAUDE.md / UI.md updates that close out ADRs 46–50.

### Out of scope

- Re-adopting an automated deploy — `publish.yml` has had no SSH step since
  2026-07-25 and this ADR does not change that.
- The private `server-2` compose file; this repo carries the example it
  mirrors.
- A distinct ISA icon (ADR 49) and any product change.

## Implementation outline

1. `web-isa` service: same image, `APP_MODE: isa`, `VIRTUAL_PATH: /isa`,
   healthcheck on `/isa/healthz`, same `mem_limit`. Gotcha: `LETSENCRYPT_HOST`
   and `HSTS` are **vhost**-scoped and already declared by `web`; declaring
   them again on a second container for the same vhost is ambiguous, so
   `web-isa` declares neither.
2. `api`: swap `VIRTUAL_HOST`/`VIRTUAL_PATH`/`VIRTUAL_PORT` for
   `VIRTUAL_HOST_MULTIPORTS`; add the three `ISA_TODOIST_*` mappings.
3. `.env.example`: the ISA credentials block, with the redirect URI written
   out.
4. `SERVER.md`: the three services, the four health curls, the multiports
   note and the fallback.
5. `HUMAN-TODO.md`: register the second Todoist app; mirror into `server-2`;
   verify multiports on the box before relying on it.
6. Close-out: CLAUDE.md ADR index rows 46–50, build order, and the new
   hard-constraint bullet; UI.md's ISA notes.

## Acceptance criteria

- [x] `docker compose -f deploy/docker-compose.example.yml config` validates
      (with `ACME_EMAIL` supplied — its absence is the pre-existing required
      check, and it still fires).
- [x] The example declares exactly two images and three app containers, all
      pinned by `GLU_TAG`.
- [x] No workflow changed, so `actionlint` and `zizmor` have nothing new to
      read — the publish/CI/security matrices are untouched by construction.
- [x] `SERVER.md` documents the four health checks — `/glu/healthz`,
      `/glu/api/healthz`, `/isa/healthz`, `/isa/api/healthz` — with the
      `mode`/`basePath` tripwires, and the multiports fallback as a
      copy-pasteable service block.
- [x] `HUMAN-TODO.md` names the second Todoist app, its exact redirect URI and
      the `ISA_` variables, plus the multiports verification.
- [ ] **On the box (owner, post-merge)**: all four curls answer, `/isa` serves
      the stopwatch, `/glu` is unchanged, and a Todoist login round-trips at
      `/isa` once the registration exists. Tracked in `HUMAN-TODO.md`;
      deployment is out of this run's scope.

## Deviations

- **The CI and publish matrices did not change at all.** The ADR anticipated
  "no third image"; in the event the dual-build Dockerfile (ADR 46) meant the
  existing `web` leg already covers both apps, so even the Trivy job needed no
  edit. One image scanned is both apps scanned.
- **`VIRTUAL_HOST_MULTIPORTS` is unverified against a running proxy** and is
  labelled as such in the compose file, in `SERVER.md` and in `HUMAN-TODO.md`.
  `docker compose config` proves the YAML-in-env survives interpolation intact;
  it cannot prove nginx-proxy's template does the right thing with it. The
  fallback is written out in full beside it and needs no code change.
- **`web-isa` deliberately declares neither `LETSENCRYPT_HOST` nor `HSTS`.**
  Both are vhost-scoped and `web` already declares them for `ioan.dev`; a
  second container declaring them for the same vhost is ambiguous at best.

## Consequences

- The box runs one more container and the same two images. A rollback is
  still one `GLU_TAG` for everything.
- The api container now holds both apps' Todoist credentials. That is the
  price of one container; the sealed cookies remain per-app and unreadable
  across paths.
- `VIRTUAL_HOST_MULTIPORTS` is a new dependency on nginx-proxy behaviour. If
  it misbehaves, the fallback is a four-container shape that needs no code
  change — which is the property worth having.
