import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { filterPlaces, placeHref, placeItems } from "./palette-items";

const labels = (items: { label: string }[]) => items.map((item) => item.label);

const item = (search: string, label: string) => {
  const found = placeItems(dataset, search).find((i) => i.label === label);
  if (!found) throw new Error(`no item ${label}`);
  return found;
};

const params = (href: string) =>
  Object.fromEntries(new URLSearchParams(href).entries());

const hrefTo = (search: string, label: string) =>
  params(placeHref(dataset, item(search, label).node, search));

describe("palette places", () => {
  it("lists the portfolio, then every region, market and product", () => {
    expect(labels(placeItems(dataset, ""))).toEqual([
      "Portfolio",
      ...labels(dataset.regions.map((r) => ({ label: r.name }))),
      ...labels(dataset.markets.map((m) => ({ label: m.name }))),
      ...labels(dataset.products.map((p) => ({ label: p.name }))),
    ]);
    expect(hrefTo("", "Germany")).toEqual({ market: "de" });
    expect(hrefTo("", "Europe")).toEqual({ region: "eu" });
  });

  it("keeps the period, mode, kpi, heat and unknown params", () => {
    const search =
      "?period=2026-03&mode=analyst&kpi=yoy&heat=yoy&ref=mail&market=us";
    expect(hrefTo(search, "Germany")).toEqual({
      period: "2026-03",
      mode: "analyst",
      kpi: "yoy",
      heat: "yoy",
      ref: "mail",
      market: "de",
    });
  });

  it("adds no period when the URL has none", () => {
    expect(hrefTo("?mode=analyst", "Germany")).toEqual({
      mode: "analyst",
      market: "de",
    });
  });

  it("keeps a comparison only while the place stays the same", () => {
    const search = "?market=de&compare=de,gb";
    expect(hrefTo(search, "Germany")).toHaveProperty("compare", "de,gb");
    expect(hrefTo(search, "Europe")).not.toHaveProperty("compare");
  });

  it.each([
    ["?market=de", "Veltrix in Germany", { market: "de" }],
    ["?region=eu", "Veltrix in Europe", { region: "eu" }],
    ["?region=eu&market=de", "Veltrix in Germany", { market: "de" }],
    ["?market=de&product=cardora", "Veltrix in Germany", { market: "de" }],
  ])("keeps the place of %s for a product", (search, label, place) => {
    expect(hrefTo(search, label)).toEqual({ ...place, product: "veltrix" });
  });

  it("drops the selected product for a region or market", () => {
    const search = "?market=de&product=veltrix";
    expect(hrefTo(search, "France")).toEqual({ market: "fr" });
    expect(hrefTo(search, "Europe")).toEqual({ region: "eu" });
    expect(hrefTo(search, "Portfolio")).toEqual({});
  });
});

describe("palette filtering", () => {
  const found = (query: string) =>
    labels(filterPlaces(placeItems(dataset, ""), query));

  it("shows everything for a blank query", () => {
    expect(found("  ")).toEqual(labels(placeItems(dataset, "")));
  });

  it.each(dataset.markets)(
    "ranks $name first for its name and ISO codes",
    ({ name, iso2, iso3 }) => {
      for (const query of [name, iso2, iso3, name.toLowerCase()])
        expect(found(query)[0]).toBe(name);
    },
  );

  it("finds a region's markets by its name, after the region", () => {
    const region = dataset.regions.find((r) => r.id === "eu");
    if (!region) throw new Error("no region");
    const results = found(region.name);
    expect(results[0]).toBe(region.name);
    expect(results).toEqual(
      expect.arrayContaining(
        dataset.markets.filter((m) => m.regionId === "eu").map((m) => m.name),
      ),
    );
  });

  it("finds nothing for text that matches no place", () => {
    expect(found("why is revenue down")).toEqual([]);
  });
});
