/**
 * The notification-only service worker (ADR 33), shared by both apps (ADR 46).
 *
 * The entire contract: this file exists so Android Chrome can show the
 * session-end notification (`registration.showNotification()` — page-context
 * construction throws there, ADR 18's recorded platform truth). It registers
 * **no `fetch` listener, ever** — that absence is ADR 04's surviving product
 * law (installable, not offline) and the e2e suite asserts it against this
 * file's source. Anything added here beyond notification handling is an ADR,
 * not a tweak.
 *
 * Scope is the registering script's directory — `/glu/` or `/isa/` — which
 * deliberately does not cover the page at the bare basePath: notifications
 * need a registration handle, not a controlled page. That is why `matchAll`
 * below must pass `includeUncontrolled` — without it the click handler finds
 * nothing and opens a second tab. A static asset gets no basePath machinery,
 * so the prefix below is read off the scope instead of being hand-written
 * (ADR 46): one file, both apps, no third copy of the constant.
 */

// "/glu/" or "/isa/" → "/glu" / "/isa" — the no-trailing-slash form, because
// the page lives at the bare basePath and the slashed form 308s (ADR 04).
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");

self.addEventListener("install", () => {
  // No cache to invalidate; new versions may activate immediately.
  self.skipWaiting();
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const app = clients.find((client) => new URL(client.url).pathname.startsWith(BASE));
        return app ? app.focus() : self.clients.openWindow(BASE);
      }),
  );
});
