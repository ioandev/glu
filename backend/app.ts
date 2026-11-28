import express, { type Express, type Router } from "express";
import cookieParser from "cookie-parser";
import { apiBasePath, readConfigs, type ServerConfig } from "./config";
import { authRoutes } from "./authRoutes";
import { todoistRoutes } from "./todoistRoutes";
import {
  API_LIMIT,
  AUTH_LIMIT,
  TODOIST_LIMIT,
  errorHandler,
  rateLimit,
  rejectCrossOriginWrites,
  securityHeaders,
} from "./security";

/**
 * The GLU API: a **stateless Todoist proxy** and nothing else (ADR 11). No
 * database, no session store — the sealed cookie is the whole persistence
 * story, permanently.
 *
 * One process, two apps (ADR 46): the same router set is mounted per app —
 * `/glu/api` and `/isa/api` — each with its own Todoist registration, its own
 * cookies and its own rate-limit buckets. The server's route table matches the
 * public URLs in both environments (dev via the Next rewrite, prod via the
 * proxy).
 */
export function createApp(configs: ServerConfig | ServerConfig[] = readConfigs()): Express {
  const apps = Array.isArray(configs) ? configs : [configs];
  const app = express();
  app.disable("x-powered-by");
  // Exactly one hop: the reverse proxy. Express then reads the client address
  // the proxy appended to `X-Forwarded-For` instead of the proxy's own —
  // without this the rate limiter below buckets every request behind the proxy
  // together. Ignored by the limiter when `CLIENT_IP_HEADER` is set.
  app.set("trust proxy", 1);
  // First, so every exit carries them — including the 404 and the terminal
  // error handler, which is where a proxy-owned header would still have
  // applied but an app-owned one is easy to forget (ADR 16 amendment).
  app.use(securityHeaders());
  app.use(express.json({ limit: "64kb" }));
  app.use(cookieParser());

  for (const config of apps) {
    const base = apiBasePath(config);
    app.use(base, buildApiRouter(config));
    // Anything else under this API prefix is a 404 as JSON, not an HTML page.
    app.use(base, (_req, res) => {
      res.status(404).json({ error: "not_found" });
    });
  }

  // Terminal, and app-level on purpose: body-parser and any uncaught handler
  // error leave as JSON exactly once, whichever mount they came through.
  app.use(errorHandler());

  return app;
}

/** One app's API surface — the pre-ADR-46 router, now built per mount. */
function buildApiRouter(config: ServerConfig): Router {
  const api = express.Router();
  // Above the limiter on purpose: a 429 here fails the container healthcheck,
  // which flips the service unhealthy, which trips the proxy's `depends_on` —
  // an outage manufactured by the component that exists to prevent one
  // (ADR 24). `basePath` says which app answered (ADR 46).
  api.get("/healthz", (_req, res) => {
    res.json({ ok: true, service: "glu-api", basePath: config.basePath });
  });
  // The floor under everything, including requests that reach no router at all:
  // 404 probes and body-parse failures still cost `express.json()` (ADR 24).
  // Each mount holds its own buckets — per-app budgets, the same answer two
  // containers would give (ADR 46).
  // Who the client is comes from `CLIENT_IP_HEADER` when the deployment names
  // one (ADR 24 amendment, 2026-11-23) — see `clientKey`.
  const { clientIpHeader } = config;
  api.use(rateLimit({ ...API_LIMIT, label: "api", clientIpHeader }));
  // Every write, on every route, present and future (ADR 11 amendment).
  api.use(rejectCrossOriginWrites(config));
  // Tighter buckets per route family, nested under the floor. Auth is the sole
  // unauthenticated surface that reaches Todoist; the todoist family spends the
  // user's upstream budget, so its sustained rate sits below Todoist's own.
  api.use("/auth", rateLimit({ ...AUTH_LIMIT, label: "auth", clientIpHeader }), authRoutes(config));
  api.use(
    "/todoist",
    rateLimit({ ...TODOIST_LIMIT, label: "todoist", clientIpHeader }),
    todoistRoutes(config),
  );
  return api;
}
