import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { rule, useAlertsApi } from "@/components/alerts/alert-test-utils";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";
// Loaded up front, so the first wait for the lazy map isn’t spent importing it.
import "@/components/charts/market-map-panels";

const renderAt = (searchParams: string) =>
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({ searchParams, hasMemory: true }),
  });

const alertList = () => screen.findByRole("list", { name: "Alerts" });

/** The row of a market in its region's card. */
const cardRow = (market: string) =>
  within(screen.getByRole("table", { name: "Europe" })).getByRole("row", {
    name: new RegExp(market),
  });

describe("Dashboard alert flags", () => {
  it("flags a breaching market in its region card, and no other", async () => {
    useAlertsApi([rule]);
    renderAt("");
    await alertList();
    expect(cardRow("Germany")).toHaveTextContent("Critical alert");
    expect(cardRow("France")).not.toHaveTextContent("alert");
  });

  it("flags it on the map and in the map's table", async () => {
    useAlertsApi([rule]);
    renderAt("");
    await alertList();
    expect(
      await screen.findByRole("link", {
        name: /^Germany: .*, critical alert$/,
      }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "View map as table" }),
    );
    expect(
      within(screen.getByRole("table", { name: /by market/ })).getByRole(
        "row",
        {
          name: /Germany/,
        },
      ),
    ).toHaveTextContent("Critical alert");
  });

  it("flags the market in view under its heading, not in it", async () => {
    useAlertsApi([rule]);
    renderAt("?market=de");
    expect(
      await screen.findByText("Breaches an alert rule."),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      /^Germany, May 2026$/,
    );
  });

  it("shows the flag on the map itself", async () => {
    useAlertsApi([rule]);
    renderAt("");
    await alertList();
    expect(
      await screen.findByRole("link", { name: /^Germany: .*critical alert$/ }),
    ).toHaveTextContent("Critical alert");
    expect(
      screen.getByRole("link", { name: /^France: / }),
    ).not.toHaveTextContent("alert");
  });

  // Germany is at 92.2% of forecast in May 2026, 91.2% in September 2025 and 91.1% for Nuvora.
  it.each([
    ["the latest month", "", false],
    ["an older month", "?period=2025-09", true],
    ["one product", "?product=nuvora", true],
  ])("judges %s as viewed", async (_view, search, breaching) => {
    useAlertsApi([{ ...rule, threshold: 91.5 }]);
    renderAt(search);
    if (breaching) await alertList();
    else await screen.findByText("No market breaches a rule.");
    if (breaching)
      expect(cardRow("Germany")).toHaveTextContent("Critical alert");
    else expect(cardRow("Germany")).not.toHaveTextContent("alert");
  });

  it("explains the map's alert icons, only those it shows", async () => {
    useAlertsApi([rule]);
    renderAt("");
    await alertList();
    const key = screen.getByRole("list", { name: "Alert key" });
    expect(key).toHaveTextContent(/^Critical alert$/);
  });

  it("has no alert key when nothing is flagged", async () => {
    useAlertsApi();
    renderAt("");
    await screen.findByText("No alert rules yet.");
    expect(
      screen.queryByRole("list", { name: "Alert key" }),
    ).not.toBeInTheDocument();
  });
});
