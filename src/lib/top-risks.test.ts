import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { topRisks } from "./top-risks";

const ids = (result: ReturnType<typeof topRisks>) =>
  result.risks.map((r) => r.market.id);
const latest = dataset.meta.latestPeriod;

describe("topRisks at the latest month", () => {
  const result = topRisks(dataset, {}, latest);

  it("lists off track, then at risk, lowest attainment first", () => {
    expect(result.basis).toBe("status");
    expect(result.risks.map((r) => r.status)).toEqual([
      "off_track",
      "off_track",
      "at_risk",
      "at_risk",
      "at_risk",
      "at_risk",
    ]);
    expect([...ids(result)].sort()).toEqual([
      "br",
      "de",
      "es",
      "fr",
      "gb",
      "it",
    ]);
    for (const status of ["off_track", "at_risk"]) {
      const values = result.risks
        .filter((r) => r.status === status)
        .map((r) => r.attainmentPct ?? 0);
      expect(values).toEqual([...values].sort((a, b) => a - b));
    }
  });

  it("carries each market's anomaly notes with their month", () => {
    const de = result.risks.find((r) => r.market.id === "de");
    expect(de?.notes).toEqual(
      dataset.markets
        .find((m) => m.id === "de")
        ?.kpis.anomalies.map(({ period, note }) => ({ period, note })),
    );
    expect(de?.notes.length).toBeGreaterThan(0);
  });
});

describe("topRisks where status doesn't apply", () => {
  it.each([
    ["a past month", {}, "2026-03"],
    ["a product", { productId: "veltrix" }, latest],
  ])(
    "ranks markets behind forecast or down year on year for %s",
    (_, node, period) => {
      const result = topRisks(dataset, node, period);
      expect(result.basis).toBe("figures");
      expect(result.risks.length).toBeGreaterThan(0);
      expect(result.risks.length).toBeLessThanOrEqual(3);
      for (const risk of result.risks) {
        expect(risk.status).toBeUndefined();
        expect(
          (risk.attainmentPct ?? 100) < 100 || (risk.yoyPct ?? 0) < 0,
        ).toBe(true);
      }
      const values = result.risks.map((r) => r.attainmentPct ?? 0);
      expect(values).toEqual([...values].sort((a, b) => a - b));
    },
  );
});

describe("topRisks by figures", () => {
  it.each([
    ["us", "2025-10"],
    ["mx", "2025-01"],
    ["us", "2025-02"],
    ["au", "2026-02"],
  ])(
    "leaves out %s in %s, whose figures round to no shortfall",
    (marketId, period) => {
      expect(topRisks(dataset, { marketId }, period)).toMatchObject({
        risks: [],
        count: 0,
      });
    },
  );

  it("counts every market that qualifies, not only the three listed", () => {
    const result = topRisks(dataset, { productId: "nuvora" }, latest);
    expect(result.risks).toHaveLength(3);
    expect(result.count).toBe(6);
  });
});

describe("topRisks scope", () => {
  it("keeps to the region", () => {
    expect(ids(topRisks(dataset, { regionId: "latam" }, latest))).toEqual([
      "br",
    ]);
  });

  it("keeps to the market", () => {
    expect(ids(topRisks(dataset, { marketId: "de" }, latest))).toEqual(["de"]);
  });

  it("is empty when nothing qualifies", () => {
    expect(topRisks(dataset, { marketId: "us" }, latest).risks).toEqual([]);
  });
});
