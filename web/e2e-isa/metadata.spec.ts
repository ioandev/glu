import { expect, test } from "../e2e/fixtures";

/**
 * ISA's document head (ADR 49). The GLU suite covers the shape of this
 * machinery route by route; what is worth asserting here is the half that
 * would be silently wrong if the mode never reached the metadata layer — the
 * name, the base path in every absolute URL, and the two apps staying
 * separately installable.
 *
 * Driven through `request`: the head is server-rendered and has nothing to do
 * with the viewport.
 */

const head = async (
  request: import("@playwright/test").APIRequestContext,
  baseURL: string | undefined,
  route = ".",
) => (await request.get(new URL(route, baseURL).toString())).text();

const meta = (html: string, property: string) => {
  const match = html.match(
    new RegExp(`<meta[^>]+(?:property|name)="${property}"[^>]+content="([^"]*)"`),
  );
  return match?.[1] ?? null;
};

test.describe("ISA names itself (ADR 49)", () => {
  test("@smoke the home document is ISA's, not GLU's", async ({ request, baseURL }) => {
    const html = await head(request, baseURL);
    expect(html).toContain("<title>ISA — an open-ended focus timer</title>");
    expect(meta(html, "og:site_name")).toBe("ISA");
    expect(meta(html, "og:title")).toBe("ISA — an open-ended focus timer");
    // The pitch may not promise a length to pick.
    expect(meta(html, "description")).not.toMatch(/pick a length/i);
  });

  test("every absolute URL carries /isa, and none doubles it", async ({ request, baseURL }) => {
    for (const route of [".", "docs", "welcome", "privacy", "terms"]) {
      const html = await head(request, baseURL, route);
      const image = meta(html, "og:image");
      expect(image, route).toContain("/isa/");
      expect(image, route).not.toMatch(/\/isa\/isa\//);
      expect(image, route).not.toContain("/glu/");
      expect(meta(html, "og:url"), route).toContain("/isa");
    }
  });

  test("the card is still a large summary on every route", async ({ request, baseURL }) => {
    for (const route of [".", "docs", "welcome"]) {
      const html = await head(request, baseURL, route);
      expect(meta(html, "twitter:card"), route).toBe("summary_large_image");
    }
  });

  test("the manifest is a second, separately installable app", async ({ request, baseURL }) => {
    const response = await request.get(new URL("manifest.webmanifest", baseURL).toString());
    const manifest = await response.json();
    expect(manifest.name).toBe("ISA");
    expect(manifest.short_name).toBe("ISA");
    expect(manifest.id).toBe("/isa/");
    expect(manifest.start_url).toBe("/isa");
    expect(manifest.scope).toBe("/isa");
    // Neither scope contains the other, which is what lets both install.
    expect("/glu".startsWith(manifest.scope)).toBe(false);
  });
});

test.describe("the manual describes the app it ships with", () => {
  test("@smoke it is ISA's manual, and it says Stop rather than zero", async ({
    request,
    baseURL,
  }) => {
    const html = await head(request, baseURL, "docs");
    expect(html).toContain("How ISA works");
    // ADR 48's rule, in the user's words.
    expect(html).toMatch(/Stop is how a run finishes/i);
    expect(html).toMatch(/Minimum time to log/i);
    // The countdown-only chapters are gone, not reworded.
    expect(html).not.toMatch(/Alerts at the end of a run/i);
    expect(html).not.toMatch(/The last minute/i);
    // And no chapter promises presets.
    expect(html).not.toMatch(/5, 10, 15, 20, 30, 45 and\s+60 minutes/i);
  });

  /**
   * Driven through `page`, unlike its neighbours: next-intl serialises the
   * **whole** catalog into the payload, GLU's unused keys included, so a grep
   * of the raw HTML finds "until the clock runs out" on a page that never
   * renders it. Only what is painted can answer this question.
   */
  test("the welcome pitches the open timer", async ({ page, baseURL }) => {
    await page.goto(new URL("welcome", baseURL).toString(), { waitUntil: "load" });
    const main = page.getByRole("main");
    await expect(main).toContainText(/as long as the work does/i);
    await expect(main).not.toContainText(/pick a length/i);
    await expect(main).not.toContainText(/until the clock runs out/i);
  });

  test("the privacy policy covers both apps", async ({ request, baseURL }) => {
    const html = await head(request, baseURL, "privacy");
    expect(html).toContain("ioan.dev/glu");
    expect(html).toContain("ioan.dev/isa");
    expect(html).toContain("isa_todoist");
    expect(html).toContain("glu_todoist");
  });
});
