import { render, screen, within } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

const renderAt = (searchParams: string) =>
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({ searchParams }),
  });

const crumbs = () =>
  within(screen.getByRole("navigation", { name: "Breadcrumb" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);

const params = (link: HTMLElement) =>
  Object.fromEntries(
    new URLSearchParams(link.getAttribute("href") ?? "").entries(),
  );

describe("Dashboard breadcrumb", () => {
  it.each([
    ["", ["Portfolio"]],
    ["?region=eu", ["Portfolio", "Europe"]],
    ["?market=de", ["Portfolio", "Europe", "Germany"]],
    [
      "?market=de&product=veltrix",
      ["Portfolio", "Europe", "Germany", "Veltrix"],
    ],
    ["?product=veltrix", ["Portfolio", "Veltrix"]],
    ["?region=eu&product=veltrix", ["Portfolio", "Europe", "Veltrix"]],
  ])("shows the path for %s", (search, expected) => {
    renderAt(search);
    expect(crumbs()).toEqual(expected);
  });

  it("marks the last item as current", () => {
    renderAt("?market=de");
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByText("Germany")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("links ancestors to their own view, dropping deeper params and keeping the period", () => {
    renderAt("?market=de&product=veltrix&period=2026-03");
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(
      params(within(nav).getByRole("link", { name: "Portfolio" })),
    ).toEqual({
      period: "2026-03",
    });
    expect(params(within(nav).getByRole("link", { name: "Europe" }))).toEqual({
      region: "eu",
      period: "2026-03",
    });
    expect(params(within(nav).getByRole("link", { name: "Germany" }))).toEqual({
      market: "de",
      period: "2026-03",
    });
  });

  it("writes the latest period explicitly and keeps a non-default mode and kpi", () => {
    renderAt("?market=de&mode=analyst&kpi=yoy");
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(params(within(nav).getByRole("link", { name: "Europe" }))).toEqual({
      mode: "analyst",
      kpi: "yoy",
      region: "eu",
      period: "2026-05",
    });
  });
});

describe("Dashboard content by level", () => {
  it("shows region cards for the portfolio", () => {
    renderAt("");
    expect(screen.getAllByRole("table")).toHaveLength(4);
  });

  it("shows only that card for a region", () => {
    renderAt("?region=eu");
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("shows a products table for a market", () => {
    renderAt("?market=de&period=2026-03");
    expect(
      screen.getByRole("table", { name: "Products in Germany" }),
    ).toBeVisible();
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("marks the product current in a market and product view", () => {
    renderAt("?market=de&product=veltrix");
    const row = screen
      .getByRole("rowheader", { name: /Veltrix/ })
      .closest("tr");
    expect(row).toHaveAttribute("aria-current", "true");
  });

  it("links market names with the period and the selected product", () => {
    renderAt("?product=veltrix&period=2026-03");
    // The movers link Germany too, so read the one in its region card.
    const europe = within(screen.getByRole("table", { name: "Europe" }));
    expect(params(europe.getByRole("link", { name: "Germany" }))).toEqual({
      market: "de",
      product: "veltrix",
      period: "2026-03",
    });
  });
});

describe("Dashboard passes the URL's view on", () => {
  it("shows the Analyst tiles only in Analyst", () => {
    const { unmount } = renderAt("?mode=analyst");
    expect(screen.getByText("Prior year")).toBeVisible();
    unmount();
    renderAt("");
    expect(screen.queryByText("Prior year")).toBeNull();
  });

  it.each(["?market=de&period=2026-03", "?market=de&product=veltrix"])(
    "explains the missing status in a market view: %s",
    (search) => {
      renderAt(search);
      expect(
        screen.getByText(
          "Status is only available for whole markets in May 2026.",
        ),
      ).toBeVisible();
    },
  );
});

describe("Dashboard ignored values", () => {
  it("lists what was ignored from the link", () => {
    renderAt("?market=zz&period=2031-01");
    expect(
      screen.getByText(
        "Ignored from this link: market “zz”, period “2031-01”.",
      ),
    ).toBeVisible();
  });

  it("names a mode it doesn't know", () => {
    renderAt("?market=de&mode=Analyst");
    expect(
      screen.getByText("Ignored from this link: mode “Analyst”."),
    ).toBeVisible();
  });

  it("says nothing for a known mode", () => {
    renderAt("?mode=analyst");
    expect(screen.queryByText(/Ignored from this link/)).toBeNull();
  });

  it("says nothing for a clean URL", () => {
    renderAt("?market=de&period=2026-03");
    expect(screen.queryByText(/Ignored from this link/)).toBeNull();
  });
});
