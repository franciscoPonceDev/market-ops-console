import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { mapModel } from "./map-model";

const latest = dataset.meta.latestPeriod;
const first = dataset.meta.periods[0] ?? latest;
const view = (over: Partial<Parameters<typeof mapModel>[1]> = {}) =>
  mapModel(dataset, { node: {}, period: latest, kpi: "revenue", ...over });

describe("mapModel rows", () => {
  it("has a row for every market in view", () => {
    expect(view().rows).toHaveLength(13);
    expect(view({ node: { regionId: "eu" } }).rows.map((r) => r.id)).toEqual([
      "de",
      "gb",
      "fr",
      "it",
      "es",
    ]);
  });
});

describe("mapModel values", () => {
  it("takes each market's value for the month", () => {
    const de = view().rows.find((r) => r.id === "de");
    expect(de?.value).toBe(
      dataset.series
        .filter((s) => s.marketId === "de" && s.period === latest)
        .reduce((sum, s) => sum + s.actual, 0),
    );
  });

  it("has no value or step for MoM in the first month", () => {
    const rows = view({ kpi: "mom", period: first }).rows;
    expect(rows.every((r) => r.value === null && r.step === null)).toBe(true);
  });

  it("colours revenue on one scale across all months, so the same value gets the same step in any month", () => {
    const rows = view().rows;
    const top = rows.reduce((a, b) =>
      (b.value ?? 0) > (a.value ?? 0) ? b : a,
    );
    const { scale } = view();
    expect(top.step).toBe(scale.stepFor(top.value));
    const earlier = view({ period: first });
    expect(earlier.scale.steps).toEqual(scale.steps);
  });

  it("limits the values to the selected product", () => {
    const productId = dataset.products[0]?.id;
    const all = view().rows.find((r) => r.id === "de")?.value;
    const one = view({ node: { productId } }).rows.find(
      (r) => r.id === "de",
    )?.value;
    expect(one).toBeLessThan(all ?? 0);
  });
});

describe("mapModel names", () => {
  it("names a market with its figure and status", () => {
    const de = view().rows.find((r) => r.id === "de");
    expect(de?.text).toMatch(/^\$\d\.\d\dM$/);
    expect(de?.status).toBe("off_track");
    expect(de?.name).toBe(`Germany: revenue ${de?.text}, off track`);
  });

  it("words each kpi", () => {
    const names = (kpi: "mom" | "yoy" | "attainment") =>
      view({ kpi }).rows.find((r) => r.id === "de")?.name;
    expect(names("mom")).toMatch(/^Germany: month on month [+−]/);
    expect(names("yoy")).toMatch(/^Germany: year on year [+−]/);
    expect(names("attainment")).toMatch(/^Germany: vs forecast \d+\.\d%/);
  });

  it("leaves status out when it doesn't apply", () => {
    const earlier = view({ period: first }).rows.find((r) => r.id === "de");
    expect(earlier?.status).toBeNull();
    expect(earlier?.name).toBe(`Germany: revenue ${earlier?.text}`);
    const product = view({ node: { productId: dataset.products[0]?.id } });
    expect(product.rows.every((r) => r.status === null)).toBe(true);
  });

  it("says no data where there is no value", () => {
    const de = view({ kpi: "mom", period: first }).rows.find(
      (r) => r.id === "de",
    );
    expect(de?.text).toBe("–");
    expect(de?.name).toBe("Germany: month on month, no data");
  });
});

describe("revenue colours against the legend", () => {
  const amount = (text: string) => Number(text.replace(/[^\d.]/g, ""));
  const productIds = [
    undefined,
    ...new Set(dataset.series.map((point) => point.productId)),
  ];

  it.each(productIds)(
    "puts every shown figure inside its step's range (product %s)",
    (productId) => {
      for (const period of dataset.meta.periods) {
        const { scale, rows } = view({ node: { productId }, period });
        for (const row of rows) {
          if (row.value === null) continue;
          const step = scale.steps.find(({ index }) => index === row.step);
          const [from = "", to = ""] = (step?.label ?? "").split(" to ");
          const shown = amount(row.text);
          const where = `${row.market} ${period}: ${row.text} in ${step?.label}`;
          expect(shown, where).toBeGreaterThanOrEqual(amount(from));
          if (to.startsWith("under ")) {
            expect(shown, where).toBeLessThan(amount(to));
          } else {
            expect(shown, where).toBeLessThanOrEqual(amount(to));
          }
        }
      }
    },
  );
});
