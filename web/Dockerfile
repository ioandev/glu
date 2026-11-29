# GLU web tier (ADR 16). Next.js standalone output → slim non-root runtime.
# The build context is this package, not the repo root (ADR 22):
#   docker build -t glu-web web/
#
# One image, both apps (ADR 46): `basePath` is baked into a Next build, so the
# image carries **two** standalone trees — /app/glu and /app/isa — and a
# runtime APP_MODE env (default `glu`) picks which server starts. Run plain
# and this is the pre-ADR-46 container; run with `-e APP_MODE=isa` and the
# same image is ISA. The build runs `next build` twice; that doubled build
# time is the priced-in trade for "same containers" (ADR 46).
# syntax=docker/dockerfile:1

FROM node:25-alpine AS build
WORKDIR /repo
# Copy manifests first so the dependency layer survives source-only changes.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# NOTE: no BACKEND_URL build arg on purpose. `next build` bakes rewrite
# destinations into routes-manifest.json, so GLU keeps the /glu/api rewrite
# development-only and lets the proxy route that path to the api container in
# production (ADR 16).
ENV NEXT_TELEMETRY_DISABLED=1
# `output: 'standalone'` emits a minimal server + node_modules under
# <distDir>/standalone; static assets and public/ are copied alongside it.
# Each mode builds into its own distDir (.next / .next-isa — ADR 46's recorded
# deviation: a shared .next lets the second build reuse the first's cache and
# emit a hybrid with both prefixes baked in), and each mode's runtime tree is
# assembled exactly the way the single-app runtime stage used to be.
RUN npm run build \
 && mkdir -p /out/glu \
 && cp -r .next/standalone/. /out/glu/ \
 && cp -r .next/static /out/glu/.next/static \
 && cp -r public /out/glu/public
RUN NEXT_PUBLIC_APP_MODE=isa npm run build \
 && mkdir -p /out/isa \
 && cp -r .next-isa/standalone/. /out/isa/ \
 && cp -r .next-isa/static /out/isa/.next-isa/static \
 && cp -r public /out/isa/public

FROM node:25-alpine AS runtime
WORKDIR /app
# Fixed UID/GID 5330 — matches the host deploy perms for glu-web (server-2-perms),
# so the container process and its files line up with the server user. Replaces
# node:alpine's default `node` (uid 1000); GLU is stateless and mounts nothing.
RUN addgroup -g 5330 -S app && adduser -u 5330 -S -G app -h /app -H app
# npm never runs in this image (CMD is plain `node`); its vendored deps are
# what image scanners flag, so drop the whole toolchain from the runtime.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1 APP_MODE=glu
COPY --from=build --chown=app:app /out ./
# Attribution ships with the image (ADR 23), once — it is package-level, not
# per-mode. This package is its own build context (ADR 22), so the root
# LICENSE and NOTICE are embedded inside the generated manifest rather than
# copied as separate files.
COPY --from=build --chown=app:app /repo/LICENSES ./LICENSES
USER app
EXPOSE 3000
# basePath means the app answers under /glu (or /isa) — a probe on /healthz
# 404s silently. The probe follows APP_MODE so a mis-set env fails loudly.
HEALTHCHECK --interval=15s --timeout=5s --retries=5 \
  CMD node -e "fetch('http://localhost:3000/'+process.env.APP_MODE+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# The standalone server resolves everything relative to its own directory.
CMD ["sh", "-c", "cd /app/$APP_MODE && exec node server.js"]
