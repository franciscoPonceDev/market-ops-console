import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { buildPanel, frameOf, westToEast } from "./map-geometry";

const dataset = DatasetSchema.parse(data);
const size = { width: 480, height: 280 };
const inRegion = (regionId: string) =>
  dataset.markets.filter((market) => market.regionId === regionId);
const ids = (markets: { id: string }[]) => markets.map((market) => market.id);

describe("buildPanel", () => {
  it("has a shape for every market in the dataset", () => {
    const panel = buildPanel(dataset.markets, size);
    expect(ids(panel.markets).sort()).toEqual(ids(dataset.markets).sort());
    for (const market of panel.markets) expect(market.d).toMatch(/^M/);
  });

  it("returns its size and the land", () => {
    const panel = buildPanel(dataset.markets, size);
    expect(panel.width).toBe(480);
    expect(panel.height).toBe(280);
    expect(panel.land).toMatch(/^M/);
  });

  it("leaves out a market with no shape instead of throwing", () => {
    const panel = buildPanel(
      [...dataset.markets, { id: "zz", iso3: "ZZZ" }],
      size,
    );
    expect(ids(panel.markets)).not.toContain("zz");
    expect(panel.markets).toHaveLength(dataset.markets.length);
  });

  it("draws nothing for no markets", () => {
    expect(buildPanel([], size).markets).toEqual([]);
  });

  it("keeps all of a country's polygons in its path, such as French Guiana", () => {
    const france = buildPanel(dataset.markets, size).markets.find(
      (market) => market.id === "fr",
    );
    expect(france?.d.match(/M/g)?.length).toBeGreaterThan(1);
  });

  it("rounds coordinates to one decimal", () => {
    const { land } = buildPanel(dataset.markets, size);
    expect(land).not.toMatch(/\.\d{2}/);
  });

  it.each([
    ["the world", dataset.markets],
    ["North America", inRegion("na")],
    ["Europe", inRegion("eu")],
    ["APAC", inRegion("apac")],
    ["LATAM", inRegion("latam")],
  ])("puts every label inside its box for %s", (_, markets) => {
    const panel = buildPanel(markets, size);
    expect(panel.markets).toHaveLength(markets.length);
    for (const { x, y } of panel.markets) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(100);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(100);
    }
  });
});

describe("westToEast", () => {
  const order = westToEast(dataset.markets);

  it("lists the Americas, then Europe, then Asia and Australia", () => {
    expect(order.slice(0, 4).sort()).toEqual(["br", "ca", "mx", "us"]);
    expect(order.slice(4, 9).sort()).toEqual(["de", "es", "fr", "gb", "it"]);
    expect(order.slice(9)).toEqual(["in", "cn", "au", "jp"]);
  });

  it("does not depend on the order it is given", () => {
    expect(westToEast([...dataset.markets].reverse())).toEqual(order);
  });

  it("leaves out a market with no shape", () => {
    expect(westToEast([{ id: "zz", iso3: "ZZZ" }])).toEqual([]);
  });
});

describe("frameOf", () => {
  const panel = buildPanel(dataset.markets, size);
  const europe = ids(inRegion("eu"));

  it("is a rectangle holding those markets' anchors", () => {
    const frame = frameOf(panel, europe);
    expect(frame).not.toBeNull();
    if (!frame) return;
    for (const market of panel.markets.filter((m) => europe.includes(m.id))) {
      const x = (market.x / 100) * panel.width;
      const y = (market.y / 100) * panel.height;
      expect(x).toBeGreaterThanOrEqual(frame.x);
      expect(x).toBeLessThanOrEqual(frame.x + frame.width);
      expect(y).toBeGreaterThanOrEqual(frame.y);
      expect(y).toBeLessThanOrEqual(frame.y + frame.height);
    }
  });

  it("stays inside the panel and is smaller than it", () => {
    const frame = frameOf(panel, europe);
    expect(frame).not.toBeNull();
    if (!frame) return;
    expect(frame.x).toBeGreaterThanOrEqual(0);
    expect(frame.y).toBeGreaterThanOrEqual(0);
    expect(frame.x + frame.width).toBeLessThanOrEqual(panel.width);
    expect(frame.y + frame.height).toBeLessThanOrEqual(panel.height);
    expect(frame.width).toBeLessThan(panel.width / 2);
  });

  it("is null for markets the panel doesn't have", () => {
    expect(frameOf(panel, ["zz"])).toBeNull();
    expect(frameOf(panel, [])).toBeNull();
  });
});
