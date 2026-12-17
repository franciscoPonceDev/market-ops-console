import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  cvdDistance,
  lightness,
  type Deficiency,
} from "./contrast";

type Theme = "light" | "dark";
type Pair = Record<Theme, string>;

const css = readFileSync(
  path.join(import.meta.dirname, "../app/globals.css"),
  "utf8",
);

/** Every `--name: light-dark(#a, #b)` declaration in globals.css. */
const tokens = new Map<string, Pair>();
for (const match of css.matchAll(
  /--([a-z0-9-]+):\s*light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)/gi,
)) {
  const [, name, light, dark] = match;
  if (name && light && dark) tokens.set(name, { light, dark });
}

function token(name: string, theme: Theme): string {
  const pair = tokens.get(name);
  if (!pair) throw new Error(`Missing colour token --${name}`);
  return pair[theme];
}

const themes: Theme[] = ["light", "dark"];

function ratio(fg: string, bg: string, theme: Theme): number {
  return contrastRatio(token(fg, theme), token(bg, theme));
}

describe("contrastRatio", () => {
  it("is 21 for black on white and 1 for the same colour", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contrastRatio("#336699", "#336699")).toBeCloseTo(1, 5);
  });
});

describe("colour tokens in globals.css", () => {
  it("has a light and a dark value for every theme colour", () => {
    const mapped = [
      ...css.matchAll(/--color-([a-z0-9-]+):\s*var\(--([a-z0-9-]+)\)/g),
    ];
    expect(mapped.length).toBeGreaterThan(30);
    for (const [, utility, source] of mapped) {
      expect(source, `--color-${utility} has no source`).toBeDefined();
      expect(
        tokens.has(source ?? ""),
        `--${source} behind --color-${utility} is not a light-dark() pair`,
      ).toBe(true);
    }
  });
});

const textPairs: [string, string][] = [
  ...["canvas", "surface", "sunken"].flatMap((bg): [string, string][] => [
    ["ink", bg],
    ["muted", bg],
  ]),
  ["accent", "canvas"],
  ["accent", "surface"],
  ["on-accent", "accent"],
  ["on-accent", "accent-hover"],
  ...[
    "ink",
    "muted",
    "accent",
    "on-track-text",
    "at-risk-text",
    "off-track-text",
  ].map((fg): [string, string] => [fg, "hover"]),
  ["on-segment", "segment"],
  ["on-track-text", "surface"],
  ["at-risk-text", "at-risk-tint"],
  ["at-risk-text", "surface"],
  ["off-track-text", "off-track-tint"],
  ["off-track-text", "surface"],
  ["ai-text", "ai-surface"],
  ["ink", "ai-surface"],
  ["muted", "ai-surface"],
];

describe("text contrast (4.5:1)", () => {
  for (const theme of themes) {
    it.each(textPairs)(`${theme}: %s on %s`, (fg, bg) => {
      expect(ratio(fg, bg, theme)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

const graphicPairs: [string, string][] = [
  ["control", "canvas"],
  ["control", "surface"],
  ["ai-border", "ai-surface"],
  ["ai-border", "surface"],
  ["on-track-mark", "surface"],
  ["at-risk-mark", "surface"],
  ["off-track-mark", "surface"],
  ["off-track-mark", "off-track-tint"],
  ["segment-border", "canvas"],
  ["segment-border", "surface"],
  ["focus", "canvas"],
  ["focus", "surface"],
  ["data-outline", "canvas"],
  ["data-outline", "surface"],
];

describe("non-text contrast (3:1)", () => {
  for (const theme of themes) {
    it.each(graphicPairs)(`${theme}: %s on %s`, (fg, bg) => {
      expect(ratio(fg, bg, theme)).toBeGreaterThanOrEqual(3);
    });
  }
});

const series = ["series-1", "series-2", "series-3", "series-4", "series-5"];

describe("chart series colours", () => {
  for (const theme of themes) {
    it.each(series)(`${theme}: %s is 3:1 on surface`, (name) => {
      expect(ratio(name, "surface", theme)).toBeGreaterThanOrEqual(3);
    });

    it.each(["protanopia", "deuteranopia"] as const)(
      `${theme}, %s: every series differs from the others`,
      (deficiency) => {
        for (const [i, a] of series.entries()) {
          for (const b of series.slice(i + 1)) {
            expect(
              cvdDistance(token(a, theme), token(b, theme), deficiency),
              `${a} vs ${b}`,
            ).toBeGreaterThanOrEqual(15);
          }
        }
      },
    );
  }
});

const dataSteps = [...steps("seq", 5), ...steps("div", 7)];

describe("text on data steps (4.5:1)", () => {
  for (const theme of themes) {
    it.each(dataSteps)(`${theme}: %s`, (step) => {
      expect(ratio(`${step}-text`, step, theme)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

function lightnessOf(name: string, theme: Theme): number {
  return lightness(token(name, theme));
}

function steps(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`);
}

function isStrictlyMonotone(values: number[], direction: 1 | -1): boolean {
  return values.every(
    (v, i) => i === 0 || (v - (values[i - 1] ?? v)) * direction > 0,
  );
}

describe("data ramps are monotone in lightness", () => {
  it("sequential steps get steadily darker in light and lighter in dark", () => {
    const light = steps("seq", 5).map((n) => lightnessOf(n, "light"));
    const dark = steps("seq", 5).map((n) => lightnessOf(n, "dark"));
    expect(isStrictlyMonotone(light, -1), String(light)).toBe(true);
    expect(isStrictlyMonotone(dark, 1), String(dark)).toBe(true);
  });

  it("diverging steps move steadily towards the midpoint from both sides", () => {
    for (const theme of themes) {
      const all = steps("div", 7).map((n) => lightnessOf(n, theme));
      const down = theme === "light" ? 1 : -1;
      expect(isStrictlyMonotone(all.slice(0, 4), down), String(all)).toBe(true);
      expect(
        isStrictlyMonotone(all.slice(3), -down as 1 | -1),
        String(all),
      ).toBe(true);
    }
  });
});

const deficiencies: Deficiency[] = ["protanopia", "deuteranopia"];
const MIN_DISTANCE = 15;

describe("colour-vision-deficiency distinctness (CIE76 distance >= 15)", () => {
  for (const theme of themes) {
    for (const deficiency of deficiencies) {
      it(`${theme}, ${deficiency}: status marks differ from each other`, () => {
        const marks = ["on-track-mark", "at-risk-mark", "off-track-mark"];
        for (const [i, a] of marks.entries()) {
          for (const b of marks.slice(i + 1)) {
            expect(
              cvdDistance(token(a, theme), token(b, theme), deficiency),
              `${a} vs ${b}`,
            ).toBeGreaterThanOrEqual(MIN_DISTANCE);
          }
        }
      });

      it(`${theme}, ${deficiency}: diverging poles differ`, () => {
        expect(
          cvdDistance(token("div-1", theme), token("div-7", theme), deficiency),
        ).toBeGreaterThanOrEqual(MIN_DISTANCE);
      });
    }
  }
});

/** Inside the header every token is remapped to a --chrome-* pair; these are the pairs the header actually draws. */
const chromeTextPairs: [string, string][] = [
  ["chrome-ink", "chrome"],
  ["chrome-muted", "chrome"],
  ["chrome-ink", "chrome-surface"],
  ["chrome-muted", "chrome-surface"],
  ["chrome-ink", "chrome-sunken"],
  ["chrome-muted", "chrome-sunken"],
  ["chrome-accent", "chrome"],
  ["chrome-on-accent", "chrome-accent"],
  ["chrome-on-accent", "chrome-accent-hover"],
  ["chrome-ink", "chrome-hover"],
  ["chrome-muted", "chrome-hover"],
  ["chrome-accent", "chrome-hover"],
  ["chrome-off-track-text", "chrome-hover"],
  ["chrome-off-track-text", "chrome"],
  ["chrome-off-track-text", "chrome-surface"],
  ["chrome-on-segment", "chrome-segment"],
];

const chromeGraphicPairs: [string, string][] = [
  ["chrome-control", "chrome"],
  ["chrome-control", "chrome-surface"],
  ["chrome-focus", "chrome"],
  ["chrome-focus", "chrome-surface"],
  ["chrome-accent", "chrome"],
  ["chrome-segment-border", "chrome"],
  ["chrome-segment", "chrome"],
];

describe("header colours (--chrome-*)", () => {
  for (const theme of themes) {
    it.each(chromeTextPairs)(`${theme}: text %s on %s is 4.5:1`, (fg, bg) => {
      expect(ratio(fg, bg, theme)).toBeGreaterThanOrEqual(4.5);
    });

    it.each(chromeGraphicPairs)(
      `${theme}: control %s on %s is 3:1`,
      (fg, bg) => {
        expect(ratio(fg, bg, theme)).toBeGreaterThanOrEqual(3);
      },
    );
  }

  it("the .chrome class points every token at a --chrome-* pair", () => {
    const block = /\.chrome\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    for (const name of [
      "ink",
      "muted",
      "surface",
      "sunken",
      "hover",
      "line",
      "control",
      "accent",
      "accent-hover",
      "on-accent",
      "focus",
      "off-track-text",
      "segment",
      "on-segment",
      "segment-border",
    ]) {
      expect(block).toContain(`--${name}: var(--chrome-${name});`);
    }
    expect(block).not.toContain("light-dark(");
  });
});
