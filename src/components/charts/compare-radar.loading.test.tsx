import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { CompareRadar } from "./compare-radar";
// Loaded up front, so the gated import doesn’t also spend the first wait on Recharts.
import "recharts";

// The drawing's code is held back until the test lets it through.
const gate = vi.hoisted(() => {
  let release: () => void = () => {};
  const opened = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { opened, release: () => release() };
});

vi.mock("./compare-radar-plot", async (importOriginal) => {
  await gate.opened;
  return importOriginal();
});

const dataset = DatasetSchema.parse(data);

describe("CompareRadar while the drawing's code loads", () => {
  it("keeps its controls, legend, caption and table working, with a hidden Loading chart…, then draws", async () => {
    const { container } = render(
      <CompareRadar
        dataset={dataset}
        node={{}}
        period={dataset.meta.latestPeriod}
        compare={{ level: "market", ids: ["de", "gb"] }}
        hrefFor={() => "/"}
        onCompare={() => {}}
      />,
    );
    const loading = screen.getByText("Loading chart…");
    expect(loading.closest("[aria-hidden='true']")).not.toBeNull();
    expect(container.querySelector(".recharts-wrapper")).toBeNull();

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

    gate.release();
    await waitFor(() =>
      expect(container.querySelector(".recharts-wrapper")).not.toBeNull(),
    );
    expect(screen.queryByText("Loading chart…")).toBeNull();
  });
});
