import { describe, expect, it } from "vitest";
import { KPI_LABELS, scaleFor } from "./kpi-scale";

describe("KPI_LABELS", () => {
  it("names each metric for the control and legend", () => {
    expect(KPI_LABELS).toEqual({
      revenue: "Revenue",
      mom: "MoM",
      yoy: "YoY",
      attainment: "Vs forecast",
    });
  });
});

describe("format", () => {
  it("shows revenue in millions, and in dollars when every value is under $1M", () => {
    expect(scaleFor("revenue", [760_000, 3_780_000]).format(1_676_586)).toBe(
      "$1.68M",
    );
    expect(scaleFor("revenue", [90_000, 400_000]).format(90_000)).toBe(
      "$90,000",
    );
  });

  it("signs a change and shows attainment as a plain percent", () => {
    expect(scaleFor("mom", []).format(-2.5)).toBe("−2.5%");
    expect(scaleFor("yoy", []).format(4)).toBe("+4.0%");
    expect(scaleFor("attainment", []).format(100.5)).toBe("100.5%");
  });

  it("shows a dash for no value", () => {
    for (const metric of ["revenue", "mom", "yoy", "attainment"] as const) {
      expect(scaleFor(metric, [1]).format(null)).toBe("–");
    }
  });
});

describe("revenue scale", () => {
  const values = [1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000];
  const scale = scaleFor("revenue", values);

  it("is sequential with five steps of equal width", () => {
    expect(scale.ramp).toBe("seq");
    expect(scale.steps.map((step) => step.index)).toEqual([1, 2, 3, 4, 5]);
    expect(scale.steps.map((step) => step.label)).toEqual([
      "$1.00M to under $1.80M",
      "$1.80M to under $2.60M",
      "$2.60M to under $3.40M",
      "$3.40M to under $4.20M",
      "$4.20M to $5.00M",
    ]);
  });

  it("puts the lowest value in step 1 and the highest in step 5", () => {
    expect(scale.stepFor(1_000_000)).toBe(1);
    expect(scale.stepFor(5_000_000)).toBe(5);
    expect(scale.stepFor(3_000_000)).toBe(3);
  });

  it("puts a value on a step edge in the higher step", () => {
    expect(scale.stepFor(1_800_000)).toBe(2);
  });

  it("ignores missing values when building the steps", () => {
    expect(scaleFor("revenue", [null, ...values, null]).steps).toEqual(
      scale.steps,
    );
  });

  it("has one step, in the middle of the ramp, when every value is equal", () => {
    const flat = scaleFor("revenue", [2_000_000, 2_000_000]);
    expect(flat.steps).toEqual([{ index: 3, label: "$2.00M" }]);
    expect(flat.stepFor(2_000_000)).toBe(3);
  });

  it("has no steps and gives no step when there are no values", () => {
    for (const none of [[], [null]]) {
      const empty = scaleFor("revenue", none);
      expect(empty.steps).toEqual([]);
      expect(empty.stepFor(1)).toBeNull();
    }
  });
});

describe.each(["mom", "yoy"] as const)("%s scale", (metric) => {
  const scale = scaleFor(metric, [1, 2]);

  it("is diverging with seven steps, ranges named without overlap", () => {
    expect(scale.ramp).toBe("div");
    expect(scale.steps.map((step) => step.label)).toEqual([
      "Below −10%",
      "−10% to under −5%",
      "−5% to under −1%",
      "−1% to under +1%",
      "+1% to under +5%",
      "+5% to under +10%",
      "+10% or more",
    ]);
    expect(scale.steps.map((step) => step.index)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });

  it("puts zero in the middle step", () => {
    expect(scale.stepFor(0)).toBe(4);
  });

  it("puts a value on an edge in the step above it", () => {
    expect([-10, -5, -1, 1, 5, 10].map((edge) => scale.stepFor(edge))).toEqual([
      2, 3, 4, 5, 6, 7,
    ]);
  });

  it("puts a value just under an edge in the step below it", () => {
    expect(scale.stepFor(-10.1)).toBe(1);
    expect(scale.stepFor(0.94)).toBe(4);
    expect(scale.stepFor(9.94)).toBe(6);
  });

  it("does not depend on the values given", () => {
    expect(scaleFor(metric, []).steps).toEqual(scale.steps);
  });
});

describe("attainment scale", () => {
  const scale = scaleFor("attainment", []);

  it("is diverging around 100, with plain edges", () => {
    expect(scale.ramp).toBe("div");
    expect(scale.steps.map((step) => step.label)).toEqual([
      "Below 94%",
      "94% to under 97%",
      "97% to under 99%",
      "99% to under 101%",
      "101% to under 103%",
      "103% to under 106%",
      "106% or more",
    ]);
  });

  it("puts 100 in the middle step and edges in the step above", () => {
    expect(scale.stepFor(100)).toBe(4);
    expect(
      [94, 97, 99, 101, 103, 106].map((edge) => scale.stepFor(edge)),
    ).toEqual([2, 3, 4, 5, 6, 7]);
  });
});

describe("no value", () => {
  it("has no step", () => {
    for (const metric of ["revenue", "mom", "yoy", "attainment"] as const) {
      expect(scaleFor(metric, [1, 2]).stepFor(null)).toBeNull();
    }
  });
});

describe("a value that rounds onto an edge", () => {
  it("gets the step its shown figure belongs to", () => {
    const yoy = scaleFor("yoy", []);
    expect(yoy.format(9.97)).toBe("+10.0%");
    expect(yoy.stepFor(9.97)).toBe(yoy.stepFor(10));
    const attainment = scaleFor("attainment", []);
    expect(attainment.format(96.96)).toBe("97.0%");
    expect(attainment.stepFor(96.96)).toBe(attainment.stepFor(97));
  });

  it("does so for a change halfway between two shown figures", () => {
    const mom = scaleFor("mom", []);
    expect(mom.format(-10.05)).toBe("−10.1%");
    expect(mom.stepFor(-10.05)).toBe(mom.stepFor(-10.1));
    expect(mom.format(9.95)).toBe("+10.0%");
    expect(mom.stepFor(9.95)).toBe(mom.stepFor(10));
  });

  it("does so for revenue in millions", () => {
    // The first edge is 1,380,572.8, which the legend shows as $1.38M.
    const scale = scaleFor("revenue", [752_000, 3_894_864]);
    expect(scale.steps[1]?.label).toBe("$1.38M to under $2.01M");
    expect(scale.format(1_376_405)).toBe("$1.38M");
    expect(scale.stepFor(1_376_405)).toBe(2);
  });

  it("does so for revenue in whole dollars", () => {
    // The first edge is 101.4, which the legend shows as $101.
    const scale = scaleFor("revenue", [100, 107]);
    expect(scale.steps[1]?.label).toBe("$101 to under $103");
    expect(scale.stepFor(100.55)).toBe(scale.stepFor(101));
  });

  it("has one revenue step when every value is shown as the same figure", () => {
    const scale = scaleFor("revenue", [2_000_000, 2_001_000]);
    expect(scale.steps).toEqual([{ index: 3, label: "$2.00M" }]);
    expect(scale.stepFor(2_001_000)).toBe(3);
  });
});
