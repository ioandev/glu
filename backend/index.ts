import { createApp } from "./app";
import { isConfigured, readConfigs } from "./config";

/**
 * Dev and prod both load `backend/.env` through Node's own
 * `--env-file-if-exists` flag (see the npm scripts) — no dotenv dependency.
 */

const configs = readConfigs();
const app = createApp(configs);

app.listen(configs[0].port, () => {
  // Per-app, because the registrations are independent (ADR 46): a deploy can
  // legitimately run with GLU configured and ISA still waiting on its app.
  const states = configs
    .map(
      (config) =>
        `${config.basePath}: ${isConfigured(config) ? "Todoist app configured" : "no Todoist app — clean logged-out state"}`,
    )
    .join("; ");
  console.log(`[glu] api listening on :${configs[0].port} (${states})`);
});
