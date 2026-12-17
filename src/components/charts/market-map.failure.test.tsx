import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { MarketMap } from "./market-map";

// The drawing's code can't be downloaded.
vi.mock("./market-map-panels", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

describe("MarketMap when the drawing's code fails to load", () => {
  it("says so where the drawing was, and leaves the controls, legend and table working", async () => {
    // React logs caught errors; they are expected here.
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <MarketMap
        dataset={dataset}
        node={{}}
        period={dataset.meta.latestPeriod}
        kpi="revenue"
        hrefFor={() => "/"}
        onSelectKpi={() => {}}
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't show the map.",
    );
    expect(screen.getByRole("radio", { name: "MoM" })).toBeVisible();
    expect(screen.getByRole("list", { name: "Colour key" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "View map as table" }),
    ).toBeVisible();
  });
});
