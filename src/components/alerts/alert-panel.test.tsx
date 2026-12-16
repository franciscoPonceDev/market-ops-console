import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { breaches } from "@/lib/alerts";
import { server } from "@/mocks/server";
import { goOffline, renderPanel, rule, useAlertsApi } from "./alert-test-utils";

const editButton = () => screen.queryByRole("button", { name: "Edit rules" });
const breachList = () => screen.findByRole("list", { name: "Alerts" });

describe("AlertPanel", () => {
  it("claims nothing while the rules load", () => {
    useAlertsApi([rule]);
    renderPanel();
    expect(screen.getByText("Loading alert rules…")).toBeInTheDocument();
    expect(screen.queryByText(/No market breaches/)).not.toBeInTheDocument();
    expect(editButton()).not.toBeInTheDocument();
  });

  it("offers a retry, and no form, when loading fails", async () => {
    server.use(
      http.get("*/api/alerts", () => new HttpResponse(null, { status: 500 }), {
        once: true,
      }),
    );
    renderPanel();
    expect(
      await screen.findByText("Couldn’t load the alert rules."),
    ).toBeInTheDocument();
    expect(editButton()).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No alert rules yet.")).toBeInTheDocument();
  });

  it("links each breaching market with what it breached", async () => {
    useAlertsApi([rule]);
    renderPanel();
    const item = within(await breachList()).getByRole("listitem");
    expect(within(item).getByRole("link", { name: "Germany" })).toHaveAttribute(
      "href",
      "?market=de",
    );
    expect(item).toHaveTextContent(
      /Critical alert.*Vs forecast \d+\.\d% is below 100\.0%/,
    );
  });

  it("lists only the markets in view, for the month viewed", async () => {
    const wide = { ...rule, scope: "all" };
    useAlertsApi([wide]);
    const named = (period: string) =>
      [...breaches(dataset, [wide], { period }).keys()]
        .map((id) => dataset.markets.find((m) => m.id === id)!)
        .filter((m) => m.regionId === "eu")
        .map((m) => m.name);
    const { show } = renderPanel({ node: { regionId: "eu" } });
    const links = async () =>
      within(await breachList())
        .getAllByRole("link")
        .map((link) => link.textContent);
    expect(await links()).toEqual(named(dataset.meta.latestPeriod));
    show({ period: "2026-03" });
    expect(await links()).toEqual(named("2026-03"));
  });

  it("says so when nothing breaches", async () => {
    useAlertsApi([{ ...rule, threshold: 0 }]);
    renderPanel();
    expect(
      await screen.findByText("No market breaches a rule."),
    ).toBeInTheDocument();
  });

  it("judges the product in view", async () => {
    // At May 2026 Germany is at 92.2% overall, but 91.1% for Nuvora.
    useAlertsApi([{ ...rule, threshold: 91.5 }]);
    const { show } = renderPanel();
    expect(
      await screen.findByText("No market breaches a rule."),
    ).toBeInTheDocument();
    show({ node: { productId: "nuvora" } });
    expect(await breachList()).toHaveTextContent("Germany");
  });

  it("limits the claim to the view when a market outside it breaches", async () => {
    useAlertsApi([rule]);
    renderPanel({ node: { marketId: "fr" } });
    expect(
      await screen.findByText("No market in view breaches a rule."),
    ).toBeInTheDocument();
  });

  it("announces a failed load, and keeps focus in the card on Retry", async () => {
    server.use(
      http.get("*/api/alerts", () => new HttpResponse(null, { status: 500 })),
    );
    renderPanel();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t load the alert rules.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(screen.getByRole("group", { name: "Alerts" })).toHaveFocus();
  });

  it("says so when loading offline", async () => {
    goOffline();
    renderPanel();
    expect(
      await screen.findByText("Couldn’t load the alert rules."),
    ).toBeInTheDocument();
  });
});
