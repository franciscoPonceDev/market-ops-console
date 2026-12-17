import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { CompareRadar } from "./compare-radar";

// The drawing's code can't be downloaded.
vi.mock("./compare-radar-plot", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

const dataset = DatasetSchema.parse(data);

describe("CompareRadar when the drawing's code fails to load", () => {
  it("says so where the drawing was, and leaves the controls, legend and table working", async () => {
    // React logs caught errors; they are expected here.
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <CompareRadar
        dataset={dataset}
        node={{}}
        period={dataset.meta.latestPeriod}
        compare={{ level: "market", ids: ["de", "gb"] }}
        hrefFor={() => "/"}
        onCompare={() => {}}
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't show the radar chart.",
    );
    expect(
      within(screen.getByRole("list", { name: "Compared" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(2);
    await userEvent.click(screen.getByRole("radio", { name: "Share" }));
    expect(screen.getByTestId("radar-caption")).toHaveTextContent("Share");
    expect(
      screen.getByRole("button", { name: "View comparison as table" }),
    ).toBeVisible();
  });
});
