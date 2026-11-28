import { APP_MODE } from "@/lib/appMode";

/**
 * Liveness probe for the container healthcheck and the deploy smoke step.
 * `basePath` applies, so the real URL is `/glu/healthz` — or `/isa/healthz` on
 * the ISA build — and a healthcheck aimed at a bare `/healthz` silently 404s
 * (ADR 16's documented gotcha).
 *
 * `mode` is ADR 46's tripwire: it is how a human (or the Dockerfile
 * healthcheck) tells which build answered, since the two modes are otherwise
 * deliberately identical at this endpoint.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json({ ok: true, service: "glu-web", mode: APP_MODE });
}
