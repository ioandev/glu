# Server required state — `ioan.dev`

ADR 16 Phase B deploys GLU to a single box. Provisioning that box is **outside
this repo**; this file is the contract the deploy workflow assumes.

## Required before the first deploy

1. **DNS** — `ioan.dev` A/AAAA records already point at the server.
2. **Docker** — Docker Engine ≥ 26 with the Compose v2 plugin
   (`docker compose version` works).
3. **Deploy user** — a non-root user (e.g. `deploy`) in the `docker` group,
   with the CI public key in `~/.ssh/authorized_keys`.
4. **Deploy directory** — `/srv/glu`, owned by that user, containing:
   - `docker-compose.yml` (from `deploy/docker-compose.example.yml`)
   - `.env` (from `deploy/.env.example`, filled in — mode `600`)

   There is no proxy config file to copy: nginx-proxy generates its own from
   the `VIRTUAL_HOST` / `VIRTUAL_PATH` variables on the `web` and `api`
   services.
5. **Ports 80/443 free** — nginx-proxy publishes them, and acme-companion needs
   port 80 reachable for the HTTP-01 challenge. If another proxy already owns
   `ioan.dev`, do **not** run this compose file's `nginx-proxy` and `acme`
   services; point the existing proxy at the two containers instead, and read
   *Client IP and rate limiting* below before you do — that is the case where
   getting the forwarded headers wrong is silent.
6. **GHCR pull access** — the images are published from the repo's own
   `GITHUB_TOKEN`. If the package is private,
   `docker login ghcr.io -u <user> -p <PAT with read:packages>` once on the box.

## GitHub secrets the deploy job needs

| Secret | Value |
|---|---|
| `SSH_HOST` | `ioan.dev` (or the box's IP) |
| `SSH_USER` | the deploy user |
| `SSH_KEY` | the private half of the key in `authorized_keys` |

Todoist client secrets are **never** given to CI — they live only in the
server's `.env` (ADR 16's secrets inventory).

## Activating the pipeline

`.github/workflows/publish.yml` ships with its `push: [main]` trigger commented
out so nothing deploys until a human decides to go live. Un-comment it, push,
and watch the first run.

## Routing

One hostname, **two apps, three app containers**, split by path (ADRs 46–50):

| Path | Container | Image |
| --- | --- | --- |
| `/glu` | `web` | `glu-web` |
| `/isa` | `web-isa` | `glu-web`, `APP_MODE=isa` |
| `/glu/api` and `/isa/api` | `api` | `glu-api` |

nginx-proxy turns each `VIRTUAL_PATH` into a plain nginx **prefix** location,
so nginx's longest-prefix-wins rule routes `/glu/api/...` to the API even
though `/glu` also matches — independent of the order the containers start in.
Verified against real nginx; the compose file records the two rules that keep
it true (no trailing slashes, `VIRTUAL_DEST` unset). `/glu` and `/isa` do not
contain each other, so the two web tiers cannot shadow one another.

The web tier is one **image** run twice because `basePath` is baked into a
Next build — one server cannot answer both prefixes. The api tier is one
**container** because Express mounts its router once per app.

### The api's two prefixes

`VIRTUAL_PATH` is single-valued, so the api uses `VIRTUAL_HOST_MULTIPORTS`,
which **replaces** `VIRTUAL_HOST` / `VIRTUAL_PATH` / `VIRTUAL_PORT` on that
service — mixing the two forms is what upstream warns against:

```yaml
VIRTUAL_HOST_MULTIPORTS: |-
  ioan.dev:
    "/glu/api":
      port: 4000
    "/isa/api":
      port: 4000
```

**This is the least-travelled piece of the chain and cannot be verified from
the repo** (ADR 50). Check it on the first deploy with the four curls below.
If it misbehaves, the fallback needs no code change:

1. On `api`, delete the multiports block and restore
   `VIRTUAL_HOST: ioan.dev`, `VIRTUAL_PATH: /glu/api`, `VIRTUAL_PORT: "4000"`.
2. Add a second service from the **same** image:

```yaml
  api-isa:
    image: ghcr.io/ioandev/glu-api:${GLU_TAG:-edge}
    restart: unless-stopped
    env_file: .env
    environment:
      NODE_ENV: production
      BASE_PATH: /isa            # serves only ISA's mount
      VIRTUAL_HOST: ioan.dev
      VIRTUAL_PATH: /isa/api
      VIRTUAL_PORT: "4000"
      ISA_TODOIST_CLIENT_ID: ${ISA_TODOIST_CLIENT_ID:-}
      ISA_TODOIST_CLIENT_SECRET: ${ISA_TODOIST_CLIENT_SECRET:-}
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:4000/isa/api/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 15s
      timeout: 5s
      retries: 5
    mem_limit: 256m
```

Four containers instead of three, one image either way.

Nothing needs `handle`-style ordering here. That was Caddy's constraint, and it
is gone.

## Client IP and rate limiting

Both tiers rate-limit per client IP in memory (ADR 24), and **neither counts
proxy hops**. They resolve the caller like this (amended 2026-11-23):

- **`CLIENT_IP_HEADER` set** (on the api *and* every web container): that
  header, and nothing else. It must name a header the edge **assigns** — one a
  caller's own copy never survives. A request without it keys to the socket
  peer (api) or one shared bucket (web), never to a header it wrote.
- **Unset**: the **rightmost** `X-Forwarded-For` entry, then the socket peer.

`X-Glu-Client-IP` and `X-Real-IP` are **not** read unless `CLIENT_IP_HEADER`
names them. Until 2026-11-23 both were read first, and behind Cloudflare →
Traefik (server-20) both arrive exactly as the browser wrote them, so any
visitor could pick their own rate-limit bucket.

With `TRUST_DOWNSTREAM_PROXY: "false"` in the compose file — the default there,
and correct while nginx-proxy is the edge — nginx-proxy assigns the forwarded
headers from `$remote_addr` rather than appending to whatever arrived. Leave
`CLIENT_IP_HEADER` unset: the apps then see a client IP nobody can forge, with
no extra configuration.

**If another proxy fronts nginx-proxy** (a CDN, or the §5 case above), two
things change, and both are easy to get silently wrong:

- Set `TRUST_DOWNSTREAM_PROXY: "true"`. Without it nginx-proxy overwrites the
  forwarded headers with the *fronting proxy's* address and **every visitor
  shares one rate-limit bucket** — the app throttles the whole internet as a
  single client. That is the safe direction to fail, but it will look like a
  GLU bug.
- Set `CLIENT_IP_HEADER` on the api and web containers to the header the
  fronting proxy assigns the real client to — behind Cloudflare,
  `CF-Connecting-IP`. That is only sound if nothing but that proxy can reach
  the origin (server-20: Cloudflare-only firewall plus Authenticated Origin
  Pulls); otherwise anyone who reaches the box directly can write the header.

**server-20** (Cloudflare → ServiceLB → Traefik, no nginx-proxy) sets
`CLIENT_IP_HEADER=CF-Connecting-IP` on both deployments in
`apps/glu/app.yaml`. Its `X-Real-IP` is the internal 10.42.x ServiceLB address
(or a caller's forgery), and its rightmost forwarded entry is that same
internal address, so without the variable every visitor shares one bucket.

Never trust the *leftmost* `X-Forwarded-For` entry anywhere in the chain: when
any hop appends, that entry is whatever the caller typed.

Verify after any proxy change, from a machine that is not the server:

```sh
# 1. Normal traffic is never limited at human rates.
for i in $(seq 1 20); do curl -s -o /dev/null -w '%{http_code} ' https://ioan.dev/glu; done

# 2. Forged headers must NOT mint a fresh bucket. This should reach 429 and
#    STAY there; repeat with a different fake IP and it must still 429.
for i in $(seq 1 300); do
  curl -s -o /dev/null -w '%{http_code}\n' \
    -H "X-Real-IP: 203.0.113.9" -H "X-Glu-Client-IP: 203.0.113.9" \
    -H "X-Forwarded-For: 203.0.113.9" \
    https://ioan.dev/glu
done | sort | uniq -c

# 3. The probes are exempt — these must never 429.
for i in $(seq 1 100); do curl -s -o /dev/null -w '%{http_code} ' https://ioan.dev/glu/healthz; done
for i in $(seq 1 100); do curl -s -o /dev/null -w '%{http_code} ' https://ioan.dev/glu/api/healthz; done

# 4. Routing goes to the right container — all four, both apps (ADR 50).
curl -s https://ioan.dev/glu/healthz       # {"ok":true,"service":"glu-web","mode":"glu"}
curl -s https://ioan.dev/isa/healthz       # {"ok":true,"service":"glu-web","mode":"isa"}
curl -s https://ioan.dev/glu/api/healthz   # {"ok":true,"service":"glu-api","basePath":"/glu"}
curl -s https://ioan.dev/isa/api/healthz   # {"ok":true,"service":"glu-api","basePath":"/isa"}
# `mode` and `basePath` are the tripwires: they are how you tell which build
# answered, since the two are otherwise identical at these endpoints.
```

If step 2 never 429s, the headers are reaching the app unmodified — nginx-proxy
is not overwriting them and spoofing works. Check `TRUST_DOWNSTREAM_PROXY`,
and that `CLIENT_IP_HEADER` names a header the edge assigns. Step 2 spends your
own IP's page bucket (240, refilling at 4/s), so expect a few seconds of 429s
on `/glu` from that machine afterwards. Behind Cloudflare's edge cache
(server-20 caches anonymous `/glu` pages for 5 minutes), add any cookie —
`-H 'Cookie: monitoring=1'` — to the `/glu` steps, or Cloudflare answers them
and the origin never counts them; `/glu/api` is never cached.

## Security headers

Only **HSTS** comes from the proxy (the `HSTS` variable on the `web` service),
because it is a statement about the TLS connection. `X-Content-Type-Options`,
`X-Frame-Options`, `Referrer-Policy` and both CSPs are sent by the apps
themselves — `web/next.config.ts` and `web/src/proxy.ts` for the page tier,
`backend/security.ts` for the API — so they survive a proxy swap and are
covered by the test suites. Do not add any of them to proxy config: a second
`Content-Security-Policy` header intersects with the app's and the page stops
hydrating, which is the 2026-07-25 audit's F-2 all over again.

## Rollback

Images are tagged `:sha-<short>` as well as `:latest`. To roll back, set
`GLU_TAG` to a known-good `:sha-…` and `docker compose up -d` — one tag pins
all three app containers, because they come from one repo and one release
train. The durable fix is `git revert` + push.
