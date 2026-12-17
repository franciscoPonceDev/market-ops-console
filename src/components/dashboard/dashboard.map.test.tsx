import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useQueryState } from "nuqs";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";
// Loaded up front, so the first wait for the lazy map isn’t spent importing it.
import "@/components/charts/market-map-panels";

function renderAt(searchParams: string, onUrlUpdate = vi.fn()) {
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({
      searchParams,
      hasMemory: true,
      onUrlUpdate,
    }),
  });
  return onUrlUpdate;
}

/** The map's own radios; the radar offers the same KPIs under another legend. */
const colourBy = async () =>
  within(await screen.findByRole("group", { name: "Colour by" }));

const mapCard = () => screen.queryByRole("heading", { name: "Markets map" });

describe("Dashboard map", () => {
  it("shows the map for the portfolio", async () => {
    renderAt("");
    expect(
      await screen.findByRole("heading", { name: "Markets map" }),
    ).toBeVisible();
  });

  it("shows the map for a region", async () => {
    renderAt("?region=eu");
    expect(
      await screen.findByRole("heading", { name: "Markets map" }),
    ).toBeVisible();
  });

  it("has no map in a market or a product in a market", async () => {
    renderAt("?market=de");
    await screen.findByRole("heading", { level: 2, name: /Germany/ });
    expect(mapCard()).toBeNull();
  });

  it("writes the chosen kpi to the URL without adding a history entry", async () => {
    const onUrlUpdate = renderAt("");
    await userEvent
      .setup()
      .click((await colourBy()).getByRole("radio", { name: "YoY" }));
    expect(onUrlUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        queryString: "?kpi=yoy",
        options: expect.objectContaining({ history: "replace" }),
      }),
    );
  });

  it("shows the kpi from the URL", async () => {
    renderAt("?kpi=attainment");
    expect(
      (await colourBy()).getByRole("radio", { name: "Vs forecast" }),
    ).toBeChecked();
  });

  it("names an unknown kpi as ignored and shows Revenue", async () => {
    renderAt("?kpi=nope");
    expect(
      await screen.findByText(/Ignored from this link: kpi “nope”/),
    ).toBeVisible();
    expect(
      (await colourBy()).getByRole("radio", { name: "Revenue" }),
    ).toBeChecked();
  });
});

describe("Dashboard map when the view changes under a market", () => {
  const caption = () => screen.getByTestId("map-caption");
  const PROMPT = /^Point at a market/;

  function Harness() {
    const [, setRegion] = useQueryState("region");
    return (
      <>
        <button onClick={() => void setRegion("eu")}>to Europe</button>
        <Dashboard dataset={dataset} />
      </>
    );
  }

  async function germanyInPortfolio() {
    render(<Harness />, {
      wrapper: withNuqsTestingAdapter({ hasMemory: true }),
    });
    return screen.findByRole("link", { name: /^Germany: / });
  }

  // Like the browser's Back: no pointer or focus event comes with it.
  const changeView = () =>
    act(async () => screen.getByRole("button", { name: "to Europe" }).click());

  it("forgets a focused market whose link is gone", async () => {
    const germany = await germanyInPortfolio();
    act(() => germany.focus());
    expect(caption()).toHaveTextContent(/^Germany: /);
    await changeView();
    expect(
      await screen.findByRole("heading", { level: 2, name: /^Europe/ }),
    ).toHaveFocus();
    expect(caption()).toHaveTextContent(PROMPT);
    expect(document.querySelector("[data-active]")).toBeNull();
  });

  it("forgets a market that was pointed at", async () => {
    const germany = await germanyInPortfolio();
    await userEvent.setup().hover(germany);
    expect(caption()).toHaveTextContent(/^Germany: /);
    await changeView();
    expect(caption()).toHaveTextContent(PROMPT);
  });
});
