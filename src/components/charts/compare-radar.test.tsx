import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { CompareRadar } from "./compare-radar";
// Loaded up front, so the first wait for the lazy drawing isn’t spent importing it.
import "./compare-radar-plot";

const dataset = DatasetSchema.parse(data);
type Props = Parameters<typeof CompareRadar>[0];

function setup(props: Partial<Props> = {}) {
  const onCompare = vi.fn();
  const all: Props = {
    dataset,
    node: {},
    period: dataset.meta.latestPeriod,
    compare: { level: "market", ids: ["de", "gb"] },
    hrefFor: (node) =>
      `?${new URLSearchParams(Object.entries(node).filter((e) => e[1] !== undefined))}`,
    onCompare,
    ...props,
  };
  const view = render(<CompareRadar {...all} />);
  return {
    ...view,
    onCompare,
    user: userEvent.setup(),
    update: (next: Partial<Props>) =>
      view.rerender(<CompareRadar {...all} {...next} />),
  };
}

const shapes = (container: HTMLElement) => [
  ...container.querySelectorAll(".recharts-radar-polygon path"),
];
// The drawing's code loads on demand.
const drawn = (container: HTMLElement) =>
  waitFor(() =>
    expect(container.querySelector(".recharts-wrapper")).not.toBeNull(),
  );
const caption = () => screen.getByTestId("radar-caption");
const legend = () => screen.getByRole("list", { name: "Compared" });

describe("CompareRadar legend", () => {
  it("lists what is compared, with drill links and status", () => {
    setup();
    const items = within(legend()).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(
      within(items[0]!).getByRole("link", { name: "Germany" }),
    ).toHaveAttribute("href", "?marketId=de");
    expect(items[0]).toHaveTextContent("Off track");
  });

  it("has no status where none applies", () => {
    setup({ period: "2026-03" });
    expect(legend()).not.toHaveTextContent("Off track");
  });
});

describe("CompareRadar chart", () => {
  it("draws a shape per series, each with its own dash and vertices", async () => {
    const { container } = setup({
      compare: { level: "market", ids: ["de", "gb", "fr"] },
    });
    await drawn(container);
    expect(shapes(container)).toHaveLength(3);
    const dashes = shapes(container).map((p) =>
      p.getAttribute("stroke-dasharray"),
    );
    expect(new Set(dashes).size).toBe(3);
    const vertex = (id: string) =>
      container
        .querySelector(`[data-series="${id}"]`)
        ?.getAttribute("data-shape");
    expect(new Set(["de", "gb", "fr"].map(vertex)).size).toBe(3);
  });

  it("colours each series' vertices like its line", async () => {
    const { container } = setup();
    await drawn(container);
    for (const [id, colour] of [
      ["de", "text-series-1"],
      ["gb", "text-series-2"],
    ]) {
      expect(
        container.querySelector(`[data-series="${id}"]`)?.closest(`.${colour}`),
      ).not.toBeNull();
    }
  });

  it("is hidden from screen readers and takes no focus", async () => {
    const { container } = setup();
    await drawn(container);
    const chart = container.querySelector(".recharts-wrapper");
    expect(chart?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(
      container.querySelector(
        ".recharts-wrapper [tabindex]:not([tabindex='-1'])",
      ),
    ).toBeNull();
  });

  it("keeps a series in place when another is added", async () => {
    const one = setup({ compare: { level: "market", ids: ["de"] } });
    await drawn(one.container);
    const before = shapes(one.container)[0]?.getAttribute("d");
    expect(before).toBeTruthy();
    one.update({ compare: { level: "market", ids: ["de", "us"] } });
    expect(shapes(one.container)[0]?.getAttribute("d")).toBe(before);
  });

  it("says why share is missing", () => {
    setup({ period: "2026-03" });
    expect(screen.getByText(/Share is only known for markets/)).toBeVisible();
    expect(screen.queryByRole("radio", { name: "Share" })).toBeNull();
  });
});

describe("CompareRadar figures", () => {
  it("shows the chosen KPI's figures in the caption", async () => {
    const { user } = setup();
    expect(caption()).toHaveTextContent(/^Revenue: Germany \$1\.68M, /);
    await user.click(screen.getByRole("radio", { name: "Share" }));
    expect(caption()).toHaveTextContent("Share: Germany 8.9%");
  });

  it("falls back to Revenue when the chosen axis goes", async () => {
    const { user, update } = setup();
    await user.click(screen.getByRole("radio", { name: "Share" }));
    update({ period: "2026-03" });
    expect(caption()).toHaveTextContent(/^Revenue: /);
    expect(screen.getByRole("radio", { name: "Revenue" })).toBeChecked();
  });

  it("has a table with value, score and status per series", async () => {
    const { user } = setup();
    await user.click(
      screen.getByRole("button", { name: "View comparison as table" }),
    );
    const table = screen.getByRole("table");
    const row = within(table).getByRole("row", { name: /Germany/ });
    expect(row).toHaveTextContent(/\$1\.68M\s*\(\d+\)/);
    expect(row).toHaveTextContent("Off track");
    expect(
      within(table).getByRole("columnheader", { name: "Share" }),
    ).toBeVisible();
  });
});

describe("CompareRadar controls", () => {
  const box = (name: string) => screen.getByRole("checkbox", { name });

  it("adds and removes what is compared", async () => {
    const { user, onCompare } = setup();
    await user.click(box("France"));
    expect(onCompare).toHaveBeenLastCalledWith(["de", "gb", "fr"]);
    await user.click(box("Germany"));
    expect(onCompare).toHaveBeenLastCalledWith(["gb"]);
  });

  it("won't uncheck the last one", () => {
    setup({ compare: { level: "market", ids: ["de"] } });
    expect(box("Germany")).toBeDisabled();
    expect(box("France")).toBeEnabled();
  });

  it("stops at five", () => {
    setup({
      compare: { level: "market", ids: ["de", "gb", "fr", "it", "es"] },
    });
    expect(box("United States")).toBeDisabled();
    expect(box("Germany")).toBeEnabled();
  });

  it("switches level with that level's defaults", async () => {
    const { user, onCompare } = setup();
    await user.click(screen.getByRole("radio", { name: "Regions" }));
    expect(onCompare).toHaveBeenLastCalledWith(["na", "eu", "apac", "latam"]);
  });
});

describe("CompareRadar screen reader support", () => {
  it("says how many can be picked, on the checkbox group", () => {
    setup();
    expect(
      screen.getByRole("group", { name: "Markets to compare" }),
    ).toHaveAccessibleDescription("Pick 1 to 5.");
  });

  it("announces the figures when the reader chooses another KPI, and nothing before that", async () => {
    const { user } = setup();
    const announcement = screen.getByTestId("radar-announcement");
    expect(announcement).toHaveAttribute("aria-live", "polite");
    expect(announcement).toHaveAttribute("aria-atomic", "true");
    expect(announcement).toBeEmptyDOMElement();
    expect(caption()).not.toHaveAttribute("aria-live");
    await user.click(screen.getByRole("radio", { name: "Share" }));
    expect(announcement).toHaveTextContent("Share: Germany 8.9%");
  });

  it("stays silent when the period, product or compared markets change from elsewhere", () => {
    const { update } = setup();
    const announcement = screen.getByTestId("radar-announcement");
    update({ period: "2026-04" });
    expect(announcement).toBeEmptyDOMElement();
    update({ node: { productId: dataset.products[0]?.id } });
    expect(announcement).toBeEmptyDOMElement();
    update({ compare: { level: "market", ids: ["de", "gb", "fr"] } });
    expect(announcement).toBeEmptyDOMElement();
  });

  it("announces the figures after the reader adds a market here", async () => {
    const { user, update } = setup();
    const announcement = screen.getByTestId("radar-announcement");
    await user.click(screen.getByRole("checkbox", { name: "France" }));
    update({ compare: { level: "market", ids: ["de", "gb", "fr"] } });
    expect(announcement).toHaveTextContent(/France/);
  });

  it("announces the figures after the reader removes a market here", async () => {
    const { user, update } = setup();
    const announcement = screen.getByTestId("radar-announcement");
    await user.click(screen.getByRole("checkbox", { name: "Germany" }));
    update({ compare: { level: "market", ids: ["gb"] } });
    expect(announcement).toHaveTextContent(/^Revenue: United Kingdom/);
  });

  it("says what the bracketed numbers in the table are", async () => {
    const { user } = setup();
    await user.click(
      screen.getByRole("button", { name: "View comparison as table" }),
    );
    expect(screen.getByRole("table")).toHaveAccessibleDescription(
      "Scores from 0 (lowest) to 100 (highest) of all 13 markets are in brackets.",
    );
  });

  it("names the level choice apart from the card", () => {
    setup();
    expect(screen.getByRole("group", { name: "Compare by" })).toBeVisible();
  });

  it("explains the scale without needing the chart", () => {
    setup();
    expect(
      screen.getByText(
        "Scores run from 0 (lowest) to 100 (highest) of all 13 markets: inner ring to outer edge on the chart.",
      ),
    ).toBeVisible();
  });
});
