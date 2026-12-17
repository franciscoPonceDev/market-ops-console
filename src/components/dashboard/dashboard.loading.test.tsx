import { render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { MapPanelsPlaceholder } from "@/components/charts/map-panels-placeholder";
import { Dashboard } from "./dashboard";

describe("what shows while code loads", () => {
  it("the figures table's block says Loading figures…", () => {
    render(
      <NuqsTestingAdapter searchParams="?mode=analyst">
        <Dashboard dataset={dataset} />
      </NuqsTestingAdapter>,
    );
    expect(screen.getByText("Loading figures…")).toBeVisible();
  });

  it("the map's block says Loading map…", () => {
    render(<MapPanelsPlaceholder inset />);
    expect(screen.getByText("Loading map…")).toBeVisible();
  });
});
