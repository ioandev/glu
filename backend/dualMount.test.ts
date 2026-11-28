import { describe, expect, it } from "vitest";
import request from "supertest";
import { sealData } from "iron-session";
import { createApp } from "./app";
import { readConfigs, redirectUri } from "./config";
import { sessionCookieName, stateCookieName, type TokenSet } from "./session";

/**
 * ADR 46: one process, two apps. These tests pin the parts of the dual-mount
 * that no single-app test can see — the second mount existing at all, the two
 * cookie namespaces staying disjoint, and the credential-less ISA app
 * degrading to ADR 11's clean logged-out state instead of an error.
 */

const ENV = {
  TODOIST_CLIENT_ID: "glu-client-id",
  TODOIST_CLIENT_SECRET: "glu-client-secret",
  SESSION_SECRET: "test-session-secret-that-is-long-enough-32",
  PUBLIC_ORIGIN: "http://localhost:3000",
} as unknown as NodeJS.ProcessEnv;

const configs = () => readConfigs(ENV);
const app = () => createApp(configs());

describe("the two mounts (ADR 46)", () => {
  it("answers healthz on both mounts, each naming its own base path", async () => {
    await request(app())
      .get("/glu/api/healthz")
      .expect(200, { ok: true, service: "glu-api", basePath: "/glu" });
    await request(app())
      .get("/isa/api/healthz")
      .expect(200, { ok: true, service: "glu-api", basePath: "/isa" });
  });

  it("404s unknown paths under either mount as JSON", async () => {
    for (const base of ["/glu", "/isa"]) {
      const missing = await request(app()).get(`${base}/api/nope`);
      expect(missing.status).toBe(404);
      expect(missing.body).toEqual({ error: "not_found" });
    }
  });

  it("derives per-app cookie names and redirect URIs from the base path", () => {
    const [glu, isa] = configs();
    expect(sessionCookieName(glu)).toBe("glu_todoist");
    expect(stateCookieName(glu)).toBe("glu_oauth_state");
    expect(sessionCookieName(isa)).toBe("isa_todoist");
    expect(stateCookieName(isa)).toBe("isa_oauth_state");
    expect(redirectUri(glu)).toBe("http://localhost:3000/glu/api/auth/todoist/callback");
    expect(redirectUri(isa)).toBe("http://localhost:3000/isa/api/auth/todoist/callback");
  });

  it("reads the ISA registration from ISA_TODOIST_* only", () => {
    const [glu, isa] = readConfigs({
      ...ENV,
      ISA_TODOIST_CLIENT_ID: "isa-client-id",
      ISA_TODOIST_CLIENT_SECRET: "isa-client-secret",
    } as unknown as NodeJS.ProcessEnv);
    expect(glu.clientId).toBe("glu-client-id");
    expect(isa.clientId).toBe("isa-client-id");
    // Shared on purpose: one secret, one origin (ADR 46).
    expect(isa.sessionSecret).toBe(glu.sessionSecret);
    expect(isa.publicOrigin).toBe(glu.publicOrigin);
  });

  it("serves the credential-less ISA mount as clean logged-out, not an error", async () => {
    // ENV carries no ISA_TODOIST_* at all — dev's normal state.
    const status = await request(app()).get("/isa/api/auth/todoist/status");
    expect(status.status).toBe(200);
    expect(status.body).toEqual({ authenticated: false });

    const login = await request(app()).get("/isa/api/auth/todoist/login");
    expect(login.status).toBe(503);
    expect(login.body).toEqual({ error: "todoist_not_configured" });
  });

  it("scopes the ISA state cookie to Path=/isa under its own name", async () => {
    const [glu, isa] = readConfigs({
      ...ENV,
      ISA_TODOIST_CLIENT_ID: "isa-client-id",
      ISA_TODOIST_CLIENT_SECRET: "isa-client-secret",
    } as unknown as NodeJS.ProcessEnv);
    const response = await request(createApp([glu, isa])).get("/isa/api/auth/todoist/login");
    expect(response.status).toBe(302);
    const setCookie = (response.headers["set-cookie"] as unknown as string[]) ?? [];
    const state = setCookie.find((header) => header.startsWith("isa_oauth_state="));
    expect(state).toBeDefined();
    expect(state).toContain("Path=/isa");
  });

  it("never authenticates one app's session cookie against the other", async () => {
    const [glu] = configs();
    const tokens: TokenSet = {
      accessToken: "glu-access-token",
      expiresAt: Date.now() + 60 * 60 * 1000,
    };
    const sealed = await sealData(tokens, { password: glu.sessionSecret });

    // The browser would never send a Path=/glu cookie to /isa — but the names
    // differing is the defense that holds even if the paths ever loosened.
    const status = await request(app())
      .get("/isa/api/auth/todoist/status")
      .set("Cookie", [`glu_todoist=${sealed}`]);
    expect(status.status).toBe(200);
    expect(status.body).toEqual({ authenticated: false });
  });
});
