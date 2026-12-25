import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  buildGlobalsQuery,
  matchTechnologies,
  parsePattern,
  resolveTechnologies,
  resolveVersion,
  type TechMeta,
  type TechPatterns,
  type TechSignals,
} from "./tech-detect";

const readPublic = <T>(name: string): T =>
  JSON.parse(
    readFileSync(
      new URL(`../../../public/analysis/${name}`, import.meta.url),
      "utf8",
    ),
  ) as T;

const patterns = readPublic<Record<string, TechPatterns>>("tech-patterns.json");
const meta = readPublic<TechMeta>("tech-meta.json");

const emptySignals = (): TechSignals => ({
  url: "https://example.com/",
  html: "",
  css: "",
  scriptSrc: [],
  meta: {},
  headers: {},
  cookies: {},
  js: {},
  dom: {},
});

const detect = (signals: Partial<TechSignals>) =>
  resolveTechnologies(
    matchTechnologies(patterns, { ...emptySignals(), ...signals }),
    patterns,
    meta,
  );

describe("parsePattern", () => {
  test("reads the version and confidence parts", () => {
    const pattern = parsePattern(
      "^Astro(?:\\sv([\\d\\.]+))?$\\;version:\\1\\;confidence:50",
    );
    expect(pattern?.version).toBe("\\1");
    expect(pattern?.confidence).toBe(50);
    expect(pattern?.regex.test("astro v4.5.0")).toBe(true);
  });

  test("caps unbounded quantifiers but keeps escaped ones", () => {
    const pattern = parsePattern("a\\+b.+c");
    expect(pattern?.regex.source).toBe("a\\+b.{1,250}c");
  });

  test("skips patterns that don't compile", () => {
    expect(parsePattern("(unclosed")).toBeNull();
  });
});

describe("resolveVersion", () => {
  test("fills groups and ternaries", () => {
    const match = /v(\d+)(-beta)?/.exec("v3")!;
    expect(resolveVersion("\\1", match)).toBe("3");
    expect(resolveVersion("\\2?beta:stable", match)).toBe("stable");
  });
});

describe("stack detection with the bundled data", () => {
  test("finds Astro and its version from the generator meta tag", () => {
    const stack = detect({ meta: { generator: ["Astro v4.5.0"] } });
    const astro = stack.find((tech) => tech.name === "Astro");
    expect(astro?.version).toBe("4.5.0");
    expect(astro?.evidence).toContain("meta generator");
    expect(astro?.description).not.toBe("");
  });

  test("reads page globals and adds implied techs", () => {
    const stack = detect({ js: { __NEXT_DATA__: "" } });
    const names = stack.map((tech) => tech.name);
    expect(names).toContain("Next.js");
    expect(names).toContain("React");
    const react = stack.find((tech) => tech.name === "React");
    expect(react?.evidence).toContain("implied by Next.js");
  });

  test("matches response headers case-insensitively", () => {
    const stack = detect({ headers: { server: "Vercel" } });
    expect(stack.map((tech) => tech.name)).toContain("Vercel");
  });

  test("finds nothing on an empty page", () => {
    expect(detect({})).toEqual([]);
  });

  test("asks the page context only for what the patterns need", () => {
    const { jsPaths, domQueries } = buildGlobalsQuery(patterns);
    expect(jsPaths).toContain("__NEXT_DATA__");
    const react = domQueries.find((query) => query.selector === "body > div");
    expect(react?.properties).toContain("_reactRootContainer");
  });
});
