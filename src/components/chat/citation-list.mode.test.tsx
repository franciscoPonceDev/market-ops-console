import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "./chat-test-utils";
import { CitationList } from "./citation-list";

vi.mock("next/navigation", () => ({
  useSearchParams: () =>
    new URLSearchParams("mode=analyst&kpi=yoy&region=apac&product=veltrix"),
}));

describe("CitationList link address", () => {
  it("keeps the display params and replaces the selection, so a new tab opens the same mode", () => {
    render(
      <CitationList
        dataset={dataset}
        citations={[{ marketId: "de", period: "2026-03" }]}
      />,
    );
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "?mode=analyst&kpi=yoy&market=de&period=2026-03",
    );
  });
});
