import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

/**
 * Which app this build is (ADR 46). LOCKSTEP: this is the one permitted mirror
 * of `src/lib/appMode.ts` — the config runs before any bundling exists, so it
 * cannot import the module. If either side changes, change both; the healthz
 * `mode` field is the tripwire.
 */
const APP_BASE_PATH = process.env.NEXT_PUBLIC_APP_MODE === "isa" ? "/isa" : "/glu";

/**
 * The dev-only proxy to the Express API (ADR 11 mounts it at `/glu/api`;
 * ADR 46 adds the `/isa/api` mount to the same process).
 *
 * Next evaluates `rewrites()` at **build** time and bakes the destination into
 * routes-manifest.json — a runtime env var in compose is read far too late to
 * matter (ADR 16's poached footgun). So this rewrite is deliberately
 * development-only: in production Caddy routes `/glu/api/*` straight to the api
 * container and nothing about the API URL is ever baked into the image.
 */
const devApiRewrites = async () => [
  {
    // `source` is matched *after* the basePath is stripped, so `/api/:path*`
    // catches the browser's `/glu/api/...` (or `/isa/api/...`). The Express
    // server mounts a router at each full prefix, so the destination keeps this
    // build's — `basePath` does not apply to an absolute rewrite destination.
    source: "/api/:path*",
    destination: `${process.env.GLU_DEV_API_URL ?? "http://localhost:4000"}${APP_BASE_PATH}/api/:path*`,
  },
];

/**
 * The non-CSP security headers the Caddyfile used to add, moved into the app
 * when the proxy became nginx-proxy (ADR 16 amendment, 2026-07-25).
 *
 * The CSP is NOT here: it is per-request and nonce-bearing, so it comes from
 * `src/proxy.ts` and nowhere else (ADR 16's earlier amendment — two
 * Content-Security-Policy headers intersect, and the losing intersection is a
 * page that never hydrates). HSTS is not here either: it belongs to whatever
 * terminates TLS, which is the proxy.
 */
const securityHeaders = async () => [
  {
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ],
  },
];

/**
 * ADR 48's mode seam, in two halves — an **alias**, not a runtime branch,
 * which is what keeps 86 countdown designs and ADR 21's takeover out of the
 * ISA bundle (and the 40 open designs out of GLU's).
 *
 * `@mode/clocks` is roster data and must stay store-free; `@mode/frame` is the
 * per-frame hook that needs the store. They are separate entries because the
 * store reads the roster at module scope, so a single entry closes an
 * evaluation cycle (see `src/clocks/mode/countdown.ts`).
 *
 * Both bundlers are configured: Turbopack is the default, webpack is what
 * `next build` still falls back to for some targets.
 */
const IS_OPEN = APP_BASE_PATH === "/isa";
const MODE_CLOCKS = IS_OPEN ? "./src/clocks/mode/open.ts" : "./src/clocks/mode/countdown.ts";
const MODE_FRAME = IS_OPEN
  ? "./src/clocks/mode/openFrame.tsx"
  : "./src/clocks/mode/countdownFrame.tsx";

const nextConfig: NextConfig = {
  headers: securityHeaders,
  turbopack: {
    resolveAlias: { "@mode/clocks": MODE_CLOCKS, "@mode/frame": MODE_FRAME },
  },
  webpack: (config) => {
    config.resolve ??= {};
    config.resolve.alias = {
      ...config.resolve.alias,
      "@mode/clocks": path.join(process.cwd(), MODE_CLOCKS),
      "@mode/frame": path.join(process.cwd(), MODE_FRAME),
    };
    return config;
  },
  // GLU is served from ioan.dev/glu — the subpath is a day-one constraint
  // (ADR 01). ADR 46 made the *which* subpath a build parameter: the ISA build
  // lives under /isa. Locally the app is at http://localhost:3000{basePath}
  // and `/` 404s either way.
  basePath: APP_BASE_PATH,
  // Per-mode build directory (ADR 46, recorded deviation). Sharing `.next`
  // between the two modes corrupts silently: `next build` reuses cached
  // artifacts across a mode switch and emits a hybrid with both prefixes
  // baked in, and `next start` serves whatever tree it finds under whatever
  // basePath *its* env says. Distinct dirs make a stale cache impossible and
  // let both builds coexist; `next start` still needs the same
  // NEXT_PUBLIC_APP_MODE as the build it should serve.
  distDir: APP_BASE_PATH === "/isa" ? ".next-isa" : ".next",
  // Minimal server + node_modules for the runtime image (ADR 16).
  output: "standalone",
  // Caddy strips `Server`; this is the matching header on the Next tier
  // (2026-07-25 security audit, F-8).
  poweredByHeader: false,
  // GLU renders zero `next/image` — comment attachments come through ADR 13's
  // hardened proxy as plain `<img>`. Leaving the optimizer on shipped `sharp`
  // (and its libvips CVEs) into the runtime image for a route nothing calls
  // (F-7). `unoptimized` retires the route; the trace exclusion is what
  // actually keeps the native library out of the image — Next traces sharp
  // whenever it is installed, optimizer or no optimizer.
  images: { unoptimized: true },
  outputFileTracingExcludes: {
    "*": ["node_modules/sharp/**", "node_modules/@img/**", "node_modules/next/node_modules/sharp/**"],
  },
  ...(process.env.NODE_ENV === "development" ? { rewrites: devApiRewrites } : {}),
};

/**
 * next-intl's plugin (ADR 44). It does one thing: alias `next-intl/config` to
 * `src/i18n/request.ts` so the server APIs can find the request configuration.
 *
 * It adds **no routing** — GLU has no `[locale]` segment and no next-intl
 * middleware, so this composes with `basePath` and `output: "standalone"`
 * without either knowing about the other. Keep it that way: turning on
 * next-intl's routing would put a second CSP-unaware redirect layer in front
 * of `proxy.ts`, which is the one file that must see every request.
 */
export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
