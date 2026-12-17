import { render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { MarketMap } from "@/components/charts/market-map";
import { Dashboard } from "./dashboard";

// The map's code is held back, so only what stands in for it shows.
const gate = vi.hoisted(() => {
  let release: () => void = () => {};
  const opened = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { opened, release: () => release() };
});

vi.mock("@/components/charts/market-map-panels", async (importOriginal) => {
  await gate.opened;
  return importOriginal();
});

describe("what shows while code loads", () => {
  it("the figures table's block says Loading figures…", () => {
    render(
      <NuqsTestingAdapter searchParams="?mode=analyst">
        <Dashboard dataset={dataset} />
      </NuqsTestingAdapter>,
    );
    expect(screen.getByText("Loading figures…")).toBeVisible();
  });

  it("the map's block says Loading map…, with its legend and table button usable", () => {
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
    expect(screen.getByText("Loading map…")).toBeVisible();
    expect(screen.getByRole("list", { name: "Colour key" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "View map as table" }),
    ).toBeEnabled();
    gate.release();
  });
});
