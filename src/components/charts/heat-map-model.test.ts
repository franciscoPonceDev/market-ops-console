import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import type { StepIndex } from "@/lib/kpi-scale";
import { heatMapModel, markFor } from "./heat-map-model";

const first = dataset.meta.periods[0] ?? "";
const view = (over: Partial<Parameters<typeof heatMapModel>[1]> = {}) =>
  heatMapModel(dataset, { node: {}, metric: "mom", ...over });
const cell = (
  model: ReturnType<typeof view>,
  marketId: string,
  period: string,
) =>
  model.rows
    .find((row) => row.id === marketId)
    ?.cells.find((c) => c.period === period);

describe("heatMapModel rows and cells", () => {
  it("has a row per market and a cell per month", () => {
    const model = view();
    expect(model.rows).toHaveLength(13);
    expect(model.periods).toEqual(dataset.meta.periods);
    for (const row of model.rows) {
      expect(row.cells.map((c) => c.period)).toEqual(dataset.meta.periods);
    }
  });

  it("keeps only a region's markets", () => {
    expect(
      view({ node: { regionId: "eu" } }).rows.map((row) => row.id),
    ).toEqual(["de", "gb", "fr", "it", "es"]);
  });
});

describe("heatMapModel Germany in March 2026", () => {
  it("is -27.2% month on month, in the lowest step", () => {
    expect(cell(view(), "de", "2026-03")).toMatchObject({
      text: "−27.2%",
      step: 1,
      mark: "−−−",
    });
  });

  it("carries the anomaly note under every metric", () => {
    for (const metric of ["mom", "yoy", "attainment"] as const) {
      expect(cell(view({ metric }), "de", "2026-03")).toMatchObject({
        anomaly: true,
        note: "Revenue fell 27% versus the prior month.",
      });
    }
    expect(cell(view(), "de", "2026-02")).toMatchObject({
      anomaly: false,
      note: null,
    });
  });

  it("has no anomaly in a product view", () => {
    const productId = dataset.products[0]?.id;
    const model = view({ node: { productId } });
    expect(model.rows.flatMap((r) => r.cells).some((c) => c.anomaly)).toBe(
      false,
    );
  });
});

describe("markFor", () => {
  it("has a mark for each step", () => {
    const steps: StepIndex[] = [1, 2, 3, 4, 5, 6, 7];
    expect(steps.map(markFor)).toEqual([
      "−−−",
      "−−",
      "−",
      "",
      "+",
      "++",
      "+++",
    ]);
  });

  it("comes from the step in every cell, never from the value", () => {
    const cells = ["mom", "yoy", "attainment"].flatMap((metric) =>
      view({ metric: metric as "mom" }).rows.flatMap((r) => r.cells),
    );
    for (const c of cells) {
      expect(c.mark).toBe(c.step === null ? "" : markFor(c.step));
    }
  });
});

describe("heatMapModel missing data", () => {
  it("has none for MoM in the first month, but has for yoy and attainment", () => {
    expect(cell(view(), "de", first)).toMatchObject({
      value: null,
      step: null,
    });
    expect(cell(view({ metric: "yoy" }), "de", first)?.value).not.toBeNull();
    expect(
      cell(view({ metric: "attainment" }), "de", first)?.value,
    ).not.toBeNull();
  });
});

describe("heatMapModel names", () => {
  it("names a cell, with its anomaly if any", () => {
    expect(cell(view(), "de", "2026-03")?.name).toBe(
      "Germany, Mar 2026: −27.2%, anomaly noted",
    );
    expect(cell(view(), "de", first)?.name).toBe("Germany, Jun 2024: no data");
  });

  it("gives the caption without repeating the market name in the note", () => {
    expect(cell(view(), "de", "2026-03")?.caption).toBe(
      "Germany, Mar 2026: month on month −27.2%. Revenue fell 27% versus the prior month.",
    );
    expect(cell(view(), "de", first)?.caption).toBe(
      "Germany, Jun 2024: no data for month on month.",
    );
  });
});
