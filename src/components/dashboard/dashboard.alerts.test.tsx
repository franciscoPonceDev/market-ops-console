import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { rule, useAlertsApi } from "@/components/alerts/alert-test-utils";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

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
});
