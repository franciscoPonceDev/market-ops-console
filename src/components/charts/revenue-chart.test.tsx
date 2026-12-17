import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RevenueChart, type RevenuePoint } from "./revenue-chart";
// Loaded up front, so the first wait for the lazy drawing isn’t spent importing it.
import "./revenue-chart-plot";

const points: RevenuePoint[] = [
  {
    period: "2026-01",
    actual: 1_000_000,
    forecast: 1_100_000,
    priorYear: 900_000,
  },
  {
    period: "2026-02",
    actual: 2_000_000,
    forecast: 1_900_000,
    priorYear: 1_500_000,
  },
  {
    period: "2026-03",
    actual: 500_000,
    forecast: 700_000,
    priorYear: 1_600_000,
  },
];

function renderChart(props: Partial<Parameters<typeof RevenueChart>[0]> = {}) {
  const onSelect = vi.fn();
  const view = render(
    <RevenueChart
      label="Revenue, Germany"
      points={points}
      anomalies={[]}
      selected="2026-02"
      onSelect={onSelect}
      {...props}
    />,
  );
  return { ...view, onSelect };
}

describe("RevenueChart drawing", () => {
  it("draws three lines told apart by dash pattern, and a legend naming them", async () => {
    const { container } = renderChart();
    const curves = () => [
      ...container.querySelectorAll(".recharts-line-curve"),
    ];
    await waitFor(() => expect(curves()).toHaveLength(3));
    const dashes = curves().map((c) => c.getAttribute("stroke-dasharray"));
    expect(new Set(dashes).size).toBe(3);
    const legend = screen.getByRole("list", { name: "Legend" });
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Actual (solid)", "Forecast (dashed)", "Prior year (dotted)"]);
  });

  it("summarizes actual revenue in the chart group's label", () => {
    renderChart();
    expect(
      screen.getByRole("group", {
        name: "Revenue, Germany, Jan 2026 to Mar 2026. Actual revenue low $0.50M in Mar 2026, high $2.00M in Feb 2026.",
      }),
    ).toBeInTheDocument();
  });
});

const JAN = "Jan 2026: actual $1.00M, forecast $1.10M, prior year $0.90M.";
const FEB = "Feb 2026: actual $2.00M, forecast $1.90M, prior year $1.50M.";
const MAR = "Mar 2026: actual $0.50M, forecast $0.70M, prior year $1.60M.";
const month = (name: string) => screen.findByRole("button", { name });
const tabStops = () =>
  screen
    .getAllByRole("button")
    .filter((el) => el.getAttribute("tabindex") === "0")
    .map((el) => el.getAttribute("aria-label"));

describe("RevenueChart month points", () => {
  it("makes each month a button labelled with its three values", async () => {
    renderChart();
    for (const name of [JAN, FEB, MAR])
      expect(await month(name)).toBeInTheDocument();
  });

  it("marks the selected month as current and captions its values", async () => {
    renderChart();
    expect(await month(FEB)).toHaveAttribute("aria-current", "true");
    expect(await month(JAN)).not.toHaveAttribute("aria-current");
    expect(screen.getByTestId("chart-caption")).toHaveTextContent(FEB);
  });

  it("puts only the selected month in the tab order", async () => {
    renderChart();
    await month(FEB);
    expect(tabStops()).toEqual([FEB]);
  });
});

describe("RevenueChart keyboard movement", () => {
  it("moves with Left, Right, Home and End, stops at the ends, and selects nothing", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderChart();
    const feb = await month(FEB);
    feb.focus();
    for (const [key, name] of [
      ["{ArrowLeft}", JAN],
      ["{ArrowLeft}", JAN],
      ["{ArrowRight}", FEB],
      ["{End}", MAR],
      ["{ArrowRight}", MAR],
      ["{Home}", JAN],
    ] as const) {
      await user.keyboard(key);
      expect(await month(name)).toHaveFocus();
      expect(tabStops()).toEqual([name]);
    }
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("leaves modified arrows to the browser", async () => {
    const user = userEvent.setup();
    renderChart();
    const feb = await month(FEB);
    feb.focus();
    await user.keyboard(
      "{Alt>}{ArrowLeft}{/Alt}{Control>}{ArrowLeft}{/Control}{Meta>}{ArrowLeft}{/Meta}",
    );
    expect(feb).toHaveFocus();
  });

  it("returns the tab stop to the selected month once focus leaves", async () => {
    const user = userEvent.setup();
    renderChart();
    (await month(FEB)).focus();
    await user.keyboard("{ArrowLeft}");
    await user.tab();
    expect(tabStops()).toEqual([FEB]);
  });

  it("keeps the same focused button when the data and selection change", async () => {
    const { rerender, onSelect } = renderChart();
    const jan = await month(JAN);
    jan.focus();
    rerender(
      <RevenueChart
        label="Revenue, Germany"
        points={points.map((p) => ({ ...p }))}
        anomalies={[]}
        selected="2026-01"
        onSelect={onSelect}
      />,
    );
    expect(await month(JAN)).toBe(jan);
    expect(jan).toHaveFocus();
  });
});

describe("RevenueChart arrow-key hint", () => {
  it("describes the chart group and the month Tab reaches, and no other", async () => {
    renderChart();
    const feb = await month(FEB);
    expect(feb).toHaveAccessibleDescription(/arrow keys/);
    expect(
      screen.getByRole("group", { name: /^Revenue, Germany/ }),
    ).toHaveAccessibleDescription(/arrow keys/);
    const described = screen
      .getAllByRole("button")
      .filter((el) => el.hasAttribute("aria-describedby"));
    expect(described).toEqual([feb]);
  });

  it("moves with the focused month", async () => {
    const user = userEvent.setup();
    renderChart();
    (await month(FEB)).focus();
    await user.keyboard("{ArrowLeft}");
    expect(await month(JAN)).toHaveAccessibleDescription(/arrow keys/);
    expect(await month(FEB)).not.toHaveAttribute("aria-describedby");
  });
});

describe("RevenueChart caption", () => {
  const caption = () => screen.getByTestId("chart-caption");

  it("follows the focused month and returns to the selected one on blur", async () => {
    const user = userEvent.setup();
    renderChart();
    (await month(FEB)).focus();
    await user.keyboard("{ArrowLeft}");
    expect(caption()).toHaveTextContent(JAN);
    await user.tab();
    expect(caption()).toHaveTextContent(FEB);
  });

  it("announces nothing itself", async () => {
    renderChart();
    await month(FEB);
    expect(caption()).not.toHaveAttribute("aria-live");
    expect(caption()).not.toHaveAttribute("role");
  });
});

describe("RevenueChart selection", () => {
  it.each(["{Enter}", " "])(
    "selects the focused month with %j",
    async (key) => {
      const user = userEvent.setup();
      const { onSelect } = renderChart();
      (await month(JAN)).focus();
      await user.keyboard(key);
      expect(onSelect).toHaveBeenCalledExactlyOnceWith("2026-01");
    },
  );

  it("selects a month clicked anywhere in its column", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderChart();
    const column = (await month(MAR)).querySelector("rect");
    if (!column) throw new Error("no column");
    await user.click(column);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("2026-03");
  });

  it("does nothing when the selected month is chosen again", async () => {
    const user = userEvent.setup();
    const { onSelect } = renderChart();
    const feb = await month(FEB);
    await user.click(feb);
    await user.keyboard("{Enter} ");
    expect(onSelect).not.toHaveBeenCalled();
  });
});

const NOTE = "Germany: Revenue fell 27% versus the prior month.";
const anomalies = [{ period: "2026-03", type: "dip", text: NOTE }];

describe("RevenueChart anomalies", () => {
  it("names the anomaly on its month, marks it with a diamond and lists it", async () => {
    renderChart({ anomalies });
    const mar = await month(`${MAR} ${NOTE}`);
    expect(mar.querySelector("[data-anomaly]")).toBeInTheDocument();
    expect((await month(JAN)).querySelector("[data-anomaly]")).toBeNull();
    const list = screen.getByRole("list", { name: "Anomalies" });
    expect(within(list).getByRole("listitem")).toHaveTextContent(
      `Mar 2026. ${NOTE}`,
    );
  });

  it("has no anomaly list when there are none", () => {
    renderChart();
    expect(screen.queryByRole("list", { name: "Anomalies" })).toBeNull();
  });
});

describe("RevenueChart table", () => {
  const open = async (props = {}) => {
    const user = userEvent.setup();
    const view = renderChart(props);
    const toggle = screen.getByRole("button", { name: "View as table" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    return {
      ...view,
      user,
      table: screen.getByRole("table", { name: "Revenue, Germany" }),
    };
  };

  it("lists every month with its values, and flags an anomaly", async () => {
    const { table } = await open({ anomalies });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Month", "Actual", "Forecast", "Prior year"]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[2]).toHaveTextContent("Mar 2026");
    expect(rows[2]).toHaveTextContent("Dip");
    expect(rows[2]).toHaveTextContent("$0.50M$0.70M$1.60M");
    expect(rows[0]).not.toHaveTextContent("Dip");
  });

  it("marks the selected row and selects from a month button", async () => {
    const { table, user, onSelect } = await open();
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows[1]).toHaveAttribute("aria-current", "true");
    expect(rows[1]).toHaveTextContent("(Selected)");
    await user.click(within(table).getByRole("button", { name: "Jan 2026" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("2026-01");
  });
});

describe("RevenueChart end months", () => {
  it("keeps every column inside the plot, and the end markers clear of its edges", async () => {
    const { container } = renderChart({ selected: "2026-03" });
    await month(MAR);
    const axis = container.querySelector(
      ".recharts-xAxis .recharts-cartesian-axis-line",
    );
    const left = Number(axis?.getAttribute("x1"));
    const right = Number(axis?.getAttribute("x2"));
    expect(right).toBeGreaterThan(left);
    for (const rect of container.querySelectorAll("g[role=button] rect")) {
      const x = Number(rect.getAttribute("x"));
      expect(x).toBeGreaterThanOrEqual(left);
      expect(x + Number(rect.getAttribute("width"))).toBeLessThanOrEqual(right);
    }
    // The largest marker, a selected anomaly, reaches 8px from its centre, plus its outline.
    const centres = [
      ...container.querySelectorAll("g[role=button] circle"),
    ].map((c) => Number(c.getAttribute("cx")));
    expect(centres).toHaveLength(3);
    expect(Math.min(...centres) - left).toBeGreaterThanOrEqual(10);
    expect(right - Math.max(...centres)).toBeGreaterThanOrEqual(10);
  });
});

describe("RevenueChart small amounts", () => {
  const small = [
    { period: "2026-01", actual: 85_627, forecast: 93_041, priorYear: 91_000 },
  ];

  it("shows whole dollars in the label, caption and table when the series stays under $1M", async () => {
    const user = userEvent.setup();
    renderChart({ points: small, selected: "2026-01" });
    const text =
      "Jan 2026: actual $85,627, forecast $93,041, prior year $91,000.";
    expect(await month(text)).toBeInTheDocument();
    expect(screen.getByTestId("chart-caption")).toHaveTextContent(text);
    await user.click(screen.getByRole("button", { name: "View as table" }));
    expect(screen.getByRole("table")).toHaveTextContent(
      "$85,627$93,041$91,000",
    );
  });
});

describe("RevenueChart semantics", () => {
  it("says which month is selected on the table's own button", async () => {
    const user = userEvent.setup();
    renderChart();
    await user.click(screen.getByRole("button", { name: "View as table" }));
    const table = screen.getByRole("table");
    expect(
      within(table).getByRole("button", { name: "Feb 2026" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      within(table).getByRole("button", { name: "Jan 2026" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("does not expose the drawing as an image, which would hide its buttons", async () => {
    renderChart();
    const svg = (await month(FEB)).closest("svg");
    expect(svg).toHaveAttribute("role", "group");
  });
});
