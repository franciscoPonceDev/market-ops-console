import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";
// Loaded up front, so the first wait for the lazy map isn’t spent importing it.
import "@/components/charts/market-map-panels";

function renderAt(searchParams: string, onUrlUpdate = vi.fn()) {
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({
      searchParams,
      hasMemory: true,
      onUrlUpdate,
    }),
  });
  return onUrlUpdate;
}

const card = () => screen.queryByRole("heading", { name: "Heat map" });
const changeShown = async () =>
  within(await screen.findByRole("group", { name: "Change shown" }));
const cellHref = async (name: RegExp) =>
  (await screen.findByRole("link", { name })).getAttribute("href") ?? "";
const params = (href: string) => new URLSearchParams(href);

describe("Dashboard heat map", () => {
  it.each([
    ["the portfolio", ""],
    ["a region", "?region=eu"],
    ["a product in every market", "?product=veltrix"],
  ])("is shown for %s", async (_name, search) => {
    renderAt(search);
    expect(
      await screen.findByRole("heading", { level: 3, name: "Heat map" }),
    ).toBeVisible();
  });

  it.each([
    ["a market", "?market=de"],
    ["a product in a market", "?market=de&product=veltrix"],
  ])("is not shown for %s", async (_name, search) => {
    renderAt(search);
    await screen.findByRole("heading", { level: 2, name: /Germany/ });
    expect(card()).toBeNull();
  });

  it("comes right after the map", async () => {
    renderAt("");
    const map = await screen.findByRole("heading", { name: "Markets map" });
    const heat = screen.getByRole("heading", { name: "Heat map" });
    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings.indexOf(heat)).toBe(headings.indexOf(map) + 1);
  });
});

describe("Dashboard heat map metric", () => {
  it("writes the chosen metric to the URL without adding a history entry", async () => {
    const onUrlUpdate = renderAt("");
    await userEvent
      .setup()
      .click((await changeShown()).getByRole("radio", { name: "YoY" }));
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        queryString: "?heat=yoy",
        options: expect.objectContaining({ history: "replace" }),
      }),
    );
  });

  it("shows MoM without a param, and the metric from the URL", async () => {
    renderAt("");
    expect(
      (await changeShown()).getByRole("radio", { name: "MoM" }),
    ).toBeChecked();
  });

  it("reads the metric from the URL", async () => {
    renderAt("?heat=attainment");
    expect(
      (await changeShown()).getByRole("radio", { name: "Vs forecast" }),
    ).toBeChecked();
  });

  it("names an unknown heat as ignored and shows MoM", async () => {
    renderAt("?heat=nope");
    expect(
      await screen.findByText(/Ignored from this link: heat “nope”/),
    ).toBeVisible();
    expect(
      (await changeShown()).getByRole("radio", { name: "MoM" }),
    ).toBeChecked();
  });
});

describe("Dashboard heat map links", () => {
  it("goes to the market in the cell's month, keeping heat, kpi, mode and product", async () => {
    renderAt(
      "?heat=yoy&kpi=attainment&mode=analyst&product=veltrix&compare=de,gb&period=2026-05",
    );
    const href = await cellHref(/^Germany, Mar 2026/);
    const p = params(href);
    expect(p.get("market")).toBe("de");
    expect(p.get("period")).toBe("2026-03");
    expect(p.get("heat")).toBe("yoy");
    expect(p.get("kpi")).toBe("attainment");
    expect(p.get("mode")).toBe("analyst");
    expect(p.get("product")).toBe("veltrix");
    expect(p.has("compare")).toBe(false);
  });

  it("keeps heat in the other links", async () => {
    renderAt("?heat=yoy");
    const link = await screen.findByRole("link", { name: /^Germany: / });
    expect(params(link.getAttribute("href") ?? "").get("heat")).toBe("yoy");
  });

  it("leaves heat out of links when it is the default", async () => {
    renderAt("");
    expect(params(await cellHref(/^Germany, Mar 2026/)).has("heat")).toBe(
      false,
    );
  });
});
