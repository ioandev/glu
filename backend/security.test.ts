import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "./app";
import {
  MIN_SESSION_SECRET_LENGTH,
  readConfig,
  readConfigs,
  redirectUri,
  type ServerConfig,
} from "./config";
import { API_LIMIT, AUTH_LIMIT, TODOIST_LIMIT } from "./security";

/**
 * The 2026-07-25 security audit's findings, each pinned by a test so the fix
 * cannot regress silently (ADR 11 / ADR 16 amendments).
 */

const env = (over: Record<string, string> = {}) =>
  ({
    TODOIST_CLIENT_ID: "test-client-id",
    TODOIST_CLIENT_SECRET: "test-client-secret",
    SESSION_SECRET: "test-session-secret-that-is-long-enough-32",
    PUBLIC_ORIGIN: "http://localhost:3000",
    ...over,
  }) as unknown as NodeJS.ProcessEnv;

const config: ServerConfig = readConfig(env());
const app = () => createApp(config);

describe("config validation (F-1, F-6)", () => {
  it("refuses to boot with a non-local origin and no SESSION_SECRET", () => {
    expect(() =>
      readConfig(env({ PUBLIC_ORIGIN: "https://ioan.dev", SESSION_SECRET: "" })),
    ).toThrow(/SESSION_SECRET is required/);
  });

  it("refuses a SESSION_SECRET below the iron-session floor", () => {
    expect(() =>
      readConfig(env({ PUBLIC_ORIGIN: "https://ioan.dev", SESSION_SECRET: "too-short" })),
      // Built from this package's own numeric constant, not from input.
      // eslint-disable-next-line security/detect-non-literal-regexp
    ).toThrow(new RegExp(`${MIN_SESSION_SECRET_LENGTH} characters`));
  });

  it("still allows the dev fallback for a local origin", () => {
    const local = readConfig(env({ PUBLIC_ORIGIN: "http://localhost:3000", SESSION_SECRET: "" }));
    expect(local.sessionSecret.length).toBeGreaterThanOrEqual(MIN_SESSION_SECRET_LENGTH);
    expect(local.secureCookies).toBe(false);
  });

  it("rejects an origin with no scheme instead of silently dropping Secure", () => {
    // The old `startsWith("https://")` test answered `false` here and set a
    // cookie without `Secure`.
    expect(() => readConfig(env({ PUBLIC_ORIGIN: "ioan.dev" }))).toThrow(/absolute URL/);
  });

  it("derives Secure from the parsed protocol and normalises the origin", () => {
    const prod = readConfig(
      env({ PUBLIC_ORIGIN: "https://ioan.dev/", SESSION_SECRET: "x".repeat(40) }),
    );
    expect(prod.secureCookies).toBe(true);
    expect(prod.publicOrigin).toBe("https://ioan.dev");
    // A trailing slash used to produce a double-slash redirect URI that
    // Todoist rejects.
    expect(redirectUri(prod)).toBe("https://ioan.dev/glu/api/auth/todoist/callback");
  });
});

/**
 * Every test file builds its app with `createApp()`, and `rateLimit()` closes
 * over a fresh `Map` per call — so buckets never leak between tests. Hoisting a
 * single app instance to module scope is the one change that would make this
 * suite order-dependent.
 */
describe("rate limiting (F-3, ADR 24)", () => {
  it("429s the auth plane past its burst and says when to come back", async () => {
    const server = app();
    for (let i = 0; i < AUTH_LIMIT.capacity; i += 1) {
      const ok = await request(server).get("/glu/api/auth/todoist/status");
      expect(ok.status).toBe(200);
    }

    const limited = await request(server).get("/glu/api/auth/todoist/status");
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ error: "rate_limited" });
    expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("meters the proxy routes too — a session is a cookie, not a rate limit", async () => {
    const server = app();
    for (let i = 0; i < TODOIST_LIMIT.capacity; i += 1) {
      const res = await request(server).get("/glu/api/todoist/projects");
      expect(res.status).toBe(401);
    }

    const limited = await request(server).get("/glu/api/todoist/projects");
    expect(limited.status).toBe(429);
  });

  it("keeps the route families independent", async () => {
    const server = app();
    for (let i = 0; i <= AUTH_LIMIT.capacity; i += 1) {
      await request(server).get("/glu/api/auth/todoist/status");
    }
    expect((await request(server).get("/glu/api/auth/todoist/status")).status).toBe(429);

    // The auth family is spent; todoist has its own bucket and the floor is
    // looser than both, so this must still reach the router.
    expect((await request(server).get("/glu/api/todoist/projects")).status).toBe(401);
  });

  it("never meters the health probe", async () => {
    const server = app();
    for (let i = 0; i < 500; i += 1) {
      const res = await request(server).get("/glu/api/healthz");
      expect(res.status).toBe(200);
    }
  });

  it("meters unrouted probes, which still cost the body parser", async () => {
    const server = app();
    let sawLimit = false;
    // The floor refills in real time while this loop runs, and API_LIMIT is the
    // one family whose refillPerMinute equals its capacity (300/300 = 5/s). Each
    // supertest round-trip costs ~1ms, so sending exactly capacity+1 requests
    // hands ~1.5 tokens back over the ~300ms window — right at the 1-token trip
    // threshold, making the final 429 depend on machine speed. Send a generous
    // burst so consumption always outruns refill: the claim under test is that
    // unrouted 404s are metered *at all*, not the exact trip count. A regression
    // that stopped metering them would 404 forever and still fail here.
    for (let i = 0; i < API_LIMIT.capacity * 2; i += 1) {
      const res = await request(server).get(`/glu/api/nope-${i}`);
      if (res.status === 429) {
        sawLimit = true;
        break;
      }
      expect(res.status).toBe(404);
    }
    expect(sawLimit).toBe(true);
  });
});

/**
 * Who the limiter thinks the caller is (ADR 24, amended 2026-11-23). The
 * finding this pins: `X-Glu-Client-IP` and `X-Real-IP` used to outrank
 * everything, and on server-20 both pass through Cloudflare and Traefik
 * untouched — so any visitor could name their own bucket and walk past every
 * limit. Each case spends one client's auth bucket (20 burst), then checks
 * whether a forged header can mint a fresh one.
 */
describe("client identity (ADR 24 amendment — no caller-chosen buckets)", () => {
  const STATUS = "/glu/api/auth/todoist/status";
  const appWith = (over: Record<string, string>) => createApp(readConfig(env(over)));

  async function spend(server: ReturnType<typeof createApp>, headers: Record<string, string>) {
    for (let i = 0; i <= AUTH_LIMIT.capacity; i += 1) {
      await request(server).get(STATUS).set(headers);
    }
    expect((await request(server).get(STATUS).set(headers)).status).toBe(429);
  }

  it("reads CLIENT_IP_HEADER trimmed and lower-cased, for both mounts; unset is empty", () => {
    expect(readConfig(env()).clientIpHeader).toBe("");
    expect(readConfig(env({ CLIENT_IP_HEADER: "   " })).clientIpHeader).toBe("");
    const configs = readConfigs(env({ CLIENT_IP_HEADER: " CF-Connecting-IP " }));
    expect(configs.map((c) => c.clientIpHeader)).toEqual(["cf-connecting-ip", "cf-connecting-ip"]);
  });

  describe("CLIENT_IP_HEADER unset (the default)", () => {
    it("keys on the rightmost forwarded entry — the one the proxy appended", async () => {
      const server = app();
      await spend(server, { "x-forwarded-for": "203.0.113.7" });

      // A different real client is unaffected…
      const other = await request(server).get(STATUS).set("x-forwarded-for", "198.51.100.8");
      expect(other.status).toBe(200);

      // …but forging the leftmost entry mints nothing: the proxy's own append
      // lands to its right.
      const spoofed = await request(server)
        .get(STATUS)
        .set("x-forwarded-for", "9.9.9.9, 203.0.113.7");
      expect(spoofed.status).toBe(429);
    });

    it("ignores a forged X-Glu-Client-IP or X-Real-IP — the finding", async () => {
      const server = app();
      await spend(server, { "x-forwarded-for": "203.0.113.7" });

      const forged = await request(server)
        .get(STATUS)
        .set("x-forwarded-for", "203.0.113.7")
        .set("x-glu-client-ip", "198.51.100.99")
        .set("x-real-ip", "198.51.100.98");
      expect(forged.status).toBe(429);
    });

    it("cannot be walked past by rotating forged headers on every request", async () => {
      const server = app();
      const statuses: number[] = [];
      for (let i = 0; i <= AUTH_LIMIT.capacity + 1; i += 1) {
        const res = await request(server)
          .get(STATUS)
          .set("x-glu-client-ip", `198.51.100.${i}`)
          .set("x-real-ip", `192.0.2.${i}`);
        statuses.push(res.status);
      }
      // All of them keyed to the one socket peer, so the bucket ran out.
      expect(statuses.at(-1)).toBe(429);
    });
  });

  describe("CLIENT_IP_HEADER=CF-Connecting-IP (server-20, behind Cloudflare)", () => {
    const behindCloudflare = () => appWith({ CLIENT_IP_HEADER: "CF-Connecting-IP" });

    it("keys each visitor on the header Cloudflare assigns", async () => {
      const server = behindCloudflare();
      await spend(server, { "cf-connecting-ip": "203.0.113.7" });

      // The legitimate path: another visitor has their own bucket.
      const other = await request(server).get(STATUS).set("cf-connecting-ip", "198.51.100.8");
      expect(other.status).toBe(200);
    });

    it("lets nothing a browser can write change the IP used", async () => {
      const server = behindCloudflare();
      await spend(server, {
        "cf-connecting-ip": "203.0.113.7",
        "x-forwarded-for": "203.0.113.7, 10.42.0.1",
      });

      // Same visitor (Cloudflare overwrites any CF-Connecting-IP they send),
      // every other header forged: still the spent bucket.
      const forged = await request(server)
        .get(STATUS)
        .set("cf-connecting-ip", "203.0.113.7")
        .set("x-glu-client-ip", "198.51.100.99")
        .set("x-real-ip", "198.51.100.98")
        .set("x-forwarded-for", "198.51.100.97, 198.51.100.96");
      expect(forged.status).toBe(429);
    });

    it("keys a request without the header to the socket, not to headers it wrote", async () => {
      const server = behindCloudflare();
      const statuses: number[] = [];
      for (let i = 0; i <= AUTH_LIMIT.capacity + 1; i += 1) {
        const res = await request(server)
          .get(STATUS)
          .set("x-glu-client-ip", `198.51.100.${i}`)
          .set("x-real-ip", `192.0.2.${i}`)
          .set("x-forwarded-for", `198.18.0.${i}`);
        statuses.push(res.status);
      }
      expect(statuses.at(-1)).toBe(429);

      // Traffic that did come through Cloudflare is not caught in that bucket.
      const visitor = await request(server).get(STATUS).set("cf-connecting-ip", "203.0.113.7");
      expect(visitor.status).toBe(200);
    });

    it("keys IPv6 visitors by their /64, so a subnet is not a bypass", async () => {
      const server = behindCloudflare();
      await spend(server, { "cf-connecting-ip": "2001:db8:1:2::1" });

      const sameSubnet = await request(server)
        .get(STATUS)
        .set("cf-connecting-ip", "2001:db8:1:2:ffff:ffff:ffff:ffff");
      expect(sameSubnet.status).toBe(429);

      const otherSubnet = await request(server).get(STATUS).set("cf-connecting-ip", "2001:db8:1:3::1");
      expect(otherSubnet.status).toBe(200);
    });
  });

  it("honours X-Glu-Client-IP only when a deployment names it (the e2e suite)", async () => {
    const server = appWith({ CLIENT_IP_HEADER: "X-Glu-Client-IP" });
    await spend(server, { "x-glu-client-ip": "e2e-w0-a" });
    const next = await request(server).get(STATUS).set("x-glu-client-ip", "e2e-w0-b");
    expect(next.status).toBe(200);
  });
});

describe("security headers (ADR 16 amendment — moved off the proxy)", () => {
  it("sends the strictest CSP there is, on a route that answers JSON", async () => {
    const res = await request(app()).get("/glu/api/healthz");
    expect(res.headers["content-security-policy"]).toBe(
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("keeps them on the exits a proxy header would have covered and an app forgets", async () => {
    // A 404 that reaches no router, and a body-parse failure that never even
    // reaches the 404 — both used to be Caddy's problem.
    const missing = await request(app()).get("/glu/api/no-such-route");
    expect(missing.status).toBe(404);
    expect(missing.headers["x-content-type-options"]).toBe("nosniff");

    const malformed = await request(app())
      .post("/glu/api/todoist/comment")
      .set("content-type", "application/json")
      .send("{not json");
    expect(malformed.status).toBe(400);
    expect(malformed.headers["content-security-policy"]).toContain("default-src 'none'");
  });

  it("never sends HSTS — that belongs to whatever terminates TLS", async () => {
    const res = await request(app()).get("/glu/api/healthz");
    expect(res.headers["strict-transport-security"]).toBeUndefined();
  });
});

describe("cross-origin write rejection (F-9)", () => {
  it("blocks a cross-site form POST to a write route", async () => {
    const res = await request(app())
      .post("/glu/api/todoist/task/1/close")
      .set("sec-fetch-site", "cross-site");
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "cross_origin_write" });
  });

  it("blocks a mismatched Origin", async () => {
    const res = await request(app())
      .post("/glu/api/todoist/task/1/close")
      .set("origin", "https://evil.example");
    expect(res.status).toBe(403);
  });

  it("blocks a form-encoded content type even with no origin headers", async () => {
    const res = await request(app())
      .post("/glu/api/todoist/comment")
      .type("form")
      .send({ taskId: "1", minutes: "5" });
    expect(res.status).toBe(415);
    expect(res.body).toEqual({ error: "unsupported_media_type" });
  });

  it("lets a same-origin JSON write through to the auth check", async () => {
    const res = await request(app())
      .post("/glu/api/todoist/comment")
      .set("sec-fetch-site", "same-origin")
      .set("origin", config.publicOrigin)
      .send({ taskId: "1", minutes: 5 });
    // 401, not 403: the guard passed and `requireTokens` answered.
    expect(res.status).toBe(401);
  });

  it("leaves reads alone", async () => {
    const res = await request(app())
      .get("/glu/api/todoist/projects")
      .set("sec-fetch-site", "cross-site");
    expect(res.status).toBe(401);
  });
});

describe("error shape (F-5)", () => {
  it("answers malformed JSON with JSON, not an HTML stack trace", async () => {
    const res = await request(app())
      .post("/glu/api/todoist/comment")
      .set("content-type", "application/json")
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "bad_request" });
    expect(res.text).not.toMatch(/<!DOCTYPE html>/i);
    expect(res.text).not.toMatch(/node_modules/);
  });

  it("answers an oversize body with JSON too", async () => {
    const res = await request(app())
      .post("/glu/api/todoist/comment")
      .set("content-type", "application/json")
      .send(JSON.stringify({ taskId: "1", minutes: 5, pad: "a".repeat(70_000) }));
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: "payload_too_large" });
    expect(res.text).not.toMatch(/node_modules/);
  });
});
