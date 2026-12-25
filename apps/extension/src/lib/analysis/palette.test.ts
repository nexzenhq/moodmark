import { describe, expect, test } from "bun:test";
import { cleanShadows, guessSpacingBase } from "./build-design";
import type { RawColor, Rgb } from "./collect-page";
import { buildPalette, oklabToOklch, rgbToOklab } from "./palette";

const color = (rgb: Rgb, usage: Partial<RawColor>): RawColor => ({
  rgb,
  background: 0,
  text: 0,
  border: 0,
  graphic: 0,
  accent: 0,
  ...usage,
});

describe("OKLab", () => {
  test("matches the reference values", () => {
    const [l, a, b] = rgbToOklab([255, 0, 0]);
    expect(l).toBeCloseTo(0.628, 3);
    expect(a).toBeCloseTo(0.2249, 3);
    expect(b).toBeCloseTo(0.1258, 3);
    const white = oklabToOklch(rgbToOklab([255, 255, 255]));
    expect(white[0]).toBeCloseTo(1, 3);
    expect(white[1]).toBeCloseTo(0, 3);
  });
});

describe("buildPalette", () => {
  test("assigns background, text and brand roles", () => {
    const palette = buildPalette(
      [
        color([255, 255, 255], { background: 1_000_000 }),
        color([17, 17, 17], { text: 5000 }),
        color([37, 99, 235], { background: 20_000, accent: 30_000 }),
        color([245, 245, 245], { background: 200_000 }),
      ],
      { themeColor: "", brandVariables: [] },
    );
    const byHex = Object.fromEntries(palette.map((item) => [item.hex, item]));
    expect(byHex["#ffffff"]?.roles).toContain("background");
    expect(byHex["#111111"]?.roles).toContain("text");
    expect(byHex["#2563eb"]?.roles).toContain("brand");
    expect(byHex["#f5f5f5"]?.roles).toContain("surface");
    // Brand colours come first.
    expect(palette[0]?.hex).toBe("#2563eb");
  });

  test("merges colours that look the same", () => {
    const palette = buildPalette(
      [
        color([255, 255, 255], { background: 1000 }),
        color([254, 254, 254], { background: 900 }),
      ],
      { themeColor: "", brandVariables: [] },
    );
    expect(palette).toHaveLength(1);
  });

  test("never makes a grey the brand colour", () => {
    const palette = buildPalette(
      [
        color([255, 255, 255], { background: 1000 }),
        color([120, 120, 120], { accent: 5000 }),
      ],
      { themeColor: "", brandVariables: [] },
    );
    expect(palette.some((item) => item.roles.includes("brand"))).toBe(false);
  });
});

describe("guessSpacingBase", () => {
  test("spots 8px and 4px grids", () => {
    const scale = (values: number[]) =>
      values.map((value) => ({ value: String(value), count: 10 }));
    expect(guessSpacingBase(scale([8, 16, 24, 32, 48]))).toBe(8);
    expect(guessSpacingBase(scale([4, 8, 12, 16, 20]))).toBe(4);
    expect(guessSpacingBase(scale([5, 7, 13, 18]))).toBeNull();
  });
});

describe("cleanShadows", () => {
  test("drops Tailwind's empty ring layers and invisible shadows", () => {
    expect(
      cleanShadows({
        "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.1) 0px 1px 3px 0px": 3,
        "rgba(0, 0, 0, 0.1) 0px 1px 3px 0px": 2,
        "rgba(255, 255, 255, 0) 1.6px 1.6px 3.2px 0px": 4,
      }),
    ).toEqual({ "rgba(0, 0, 0, 0.1) 0px 1px 3px 0px": 5 });
  });
});
