import type { Locale } from "@/lib/locale";
import type { DocumentContent } from "./types";
import { APP_MODE } from "@/lib/appMode";
import { buildDocs as buildEn } from "./en";

/**
 * Loads one language's manual (ADR 44).
 *
 * A literal `switch` over dynamic imports, for the same reason
 * `src/locales/index.ts` uses one: a computed specifier would make the bundler
 * treat every file in this directory as a possible chunk. Here it matters more
 * than it does for the catalogs — each of these modules is the largest block of
 * prose in the app, and the drawer's modal must carry exactly one of them.
 *
 * English is eager: it is the default, and on the server it is already in the
 * graph.
 */
export async function loadDocs(locale: Locale): Promise<DocumentContent> {
  // Each module builds its manual for **this build's app** (ADR 49): GLU's
  // chapters describe a countdown, ISA's describe a stopwatch, and the ones
  // they share are written once.
  switch (locale) {
    case "es":
      return (await import("./es")).buildDocs(APP_MODE);
    case "zh-Hans":
      return (await import("./zh-Hans")).buildDocs(APP_MODE);
    case "fr":
      return (await import("./fr")).buildDocs(APP_MODE);
    case "pt":
      return (await import("./pt")).buildDocs(APP_MODE);
    case "de":
      return (await import("./de")).buildDocs(APP_MODE);
    case "en":
      return buildEn(APP_MODE);
  }
}

export type { DocumentContent };
