import { describe, expect, it } from "vitest";
import { parse } from "@formatjs/icu-messageformat-parser";
import IntlMessageFormat from "intl-messageformat";
import en from "./en";
import de from "./de";
import es from "./es";
import fr from "./fr";
import pt from "./pt";
import zhHans from "./zh-Hans";

/**
 * What `satisfies Messages` cannot see (ADR 44).
 *
 * The type check proves every translation has every **key**. It says nothing
 * about what is *inside* the string, and the two failure modes that live there
 * are silent: an ICU message that does not parse throws at render time in one
 * language only, and a message that drops or renames an argument renders a
 * blank where a number should be. Both ship green.
 *
 * ADR 49 made the second one much easier to hit: `{app}` was threaded through
 * a dozen strings in six languages at once, and a translator who wrote the app
 * name as a literal instead would produce a page that is correct in one build
 * and wrong in the other.
 */

const LOCALES = { de, es, fr, pt, "zh-Hans": zhHans } as const;

type Entry = [string, string];

const flatten = (value: object, prefix = ""): Entry[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "string"
      ? [[prefix + key, child] as Entry]
      : flatten(child as object, `${prefix}${key}.`),
  );

/**
 * Every argument a message takes, **and its shape** — read off the parser's
 * own AST rather than a regular expression.
 *
 * A regex over `{name` looks sufficient and is not: a plural branch body is
 * itself brace-wrapped, so `other {Today's # sessions…}` yields a phantom
 * argument called `Today`. Two earlier cuts of this test failed on perfectly
 * correct messages for that reason and for a keyword list that mistook the
 * argument `{time}` for the ICU `time` *type*. The parser already knows the
 * difference; asking it is both shorter and right.
 *
 * `numeric` is carried because it decides what a sample value has to be: a
 * string handed to `{count, plural}` throws, and that throw is the formatter
 * reporting a real mistake rather than a gap in this test's fixtures.
 *
 * `rendered` separates an argument the reader *sees* from one that merely
 * chooses a branch. It is the difference between a translation bug and a
 * translation: Chinese has a single plural category, so `{spelled} {count,
 * plural, …}` is honestly written `{spelled}秒` — the count still selects
 * nothing and is dropped, while `spelled` must survive or the sentence loses
 * its number.
 */
interface MessageArg {
  name: string;
  numeric: boolean;
  rendered: boolean;
}

function argsOf(message: string): MessageArg[] {
  const found = new Map<string, MessageArg>();

  const walk = (nodes: unknown[]) => {
    for (const node of nodes as Array<Record<string, unknown>>) {
      const type = node.type as number;
      // 1 argument, 2 number, 3 date, 4 time, 5 select, 6 plural, 8 tag.
      if (type >= 1 && type <= 6) {
        const name = node.value as string;
        const previous = found.get(name);
        found.set(name, {
          name,
          numeric: (previous?.numeric ?? false) || type === 2 || type === 6,
          rendered: (previous?.rendered ?? false) || type <= 4,
        });
      }
      if (node.options) {
        for (const option of Object.values(node.options as Record<string, { value: unknown[] }>)) {
          walk(option.value);
        }
      }
      if (node.children) walk(node.children as unknown[]);
    }
  };

  walk(parse(message));
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const english = new Map(flatten(en));

describe.each(Object.entries(LOCALES))("%s", (name, catalog) => {
  const entries = flatten(catalog);

  it("parses as ICU, every message", () => {
    for (const [key, message] of entries) {
      expect(() => parse(message), `${name}.${key}`).not.toThrow();
    }
  });

  it("renders every argument English renders, and invents none", () => {
    const mismatched = entries
      .map(([key, message]) => {
        const theirs = argsOf(message);
        const ours = argsOf(english.get(key) ?? "");
        const names = new Set(theirs.map((arg) => arg.name));
        return {
          key,
          // A value the reader sees cannot go missing…
          dropped: ours.filter((arg) => arg.rendered && !names.has(arg.name)).map((a) => a.name),
          // …and an argument no call site supplies renders as a blank.
          invented: theirs
            .filter((arg) => !ours.some((mine) => mine.name === arg.name))
            .map((a) => a.name),
        };
      })
      .filter(({ dropped, invented }) => dropped.length > 0 || invented.length > 0);
    expect(mismatched).toEqual([]);
  });

  it("formats without throwing (ADR 49)", () => {
    for (const [key, message] of entries) {
      // Derived per message rather than enumerated once: a fixed map goes
      // stale the day a design invents an argument, and then this test starts
      // failing for its own reasons instead of the catalog's.
      const values: Record<string, unknown> = {
        b: (chunks: unknown) => chunks,
        i: (chunks: unknown) => chunks,
      };
      // Numbers where the message formats one, a string otherwise — a
      // `{count, plural}` on a string throws, which is the formatter telling
      // the truth about a real mistake.
      for (const { name, numeric } of argsOf(message)) values[name] = numeric ? 2 : "x";
      expect(
        () => new IntlMessageFormat(message, name).format(values),
        `${name}.${key}`,
      ).not.toThrow();
    }
  });
});
