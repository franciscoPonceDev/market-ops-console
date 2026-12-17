import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAlertsApi as registerAlerts } from "@/components/alerts/alert-test-utils";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "@/components/dashboard/dashboard";
import { formatRevenue } from "@/lib/format";
import { liveUpdate } from "@/lib/live/generate";
import { overlayLive } from "@/lib/live/overlay";
import { totals } from "@/lib/selectors";
import { liveApi } from "@/mocks/live";
import { server } from "@/mocks/server";
import { LIVE_INTERVAL_MS } from "./use-live";

const MARKET = "de";

/** Germany's revenue tile, as the dashboard would show it for the published figures, or for a tick of the generator. */
function revenueAt(tick?: number) {
  const source =
    tick === undefined
      ? dataset
      : overlayLive(dataset, liveUpdate(dataset, tick));
  const at = totals(source, { marketId: MARKET }, dataset.meta.latestPeriod);
  return formatRevenue(at?.actual ?? 0);
}

const revenue = () =>
  screen.getByText("Revenue", { selector: "p.text-small" }).nextElementSibling
    ?.textContent;

const liveStatus = () => screen.getByTestId("live-status");

/** How many times the live line was written to, so a repeat of the same words shows. */
function countChanges(element: HTMLElement) {
  let changes = 0;
  new MutationObserver((records) => (changes += records.length)).observe(
    element,
    { childList: true, characterData: true, subtree: true },
  );
  return () => changes;
}

const FAILED = "Couldn't get the latest figures. Trying again.";
const BACK = "Live figures are back.";

const button = (name: string) => screen.getByRole("button", { name });

function setup(search = `?market=${MARKET}`) {
  const api = liveApi();
  server.use(...api.handlers);
  registerAlerts();
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const view = render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({ searchParams: search, hasMemory: true }),
  });
  return { api, user, ...view };
}

const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

describe("Live mode", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it("is off by default: a Go live button, no request, one status region", async () => {
    const { api } = setup();
    expect(button("Go live")).toBeInTheDocument();
    await wait(LIVE_INTERVAL_MS * 3);
    expect(api.ticks).toEqual([]);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(revenue()).toBe(revenueAt());
  });

  it("fetches tick 1 at once on Go live, and says the figures are live and simulated", async () => {
    const { api, user } = setup();
    expect(revenueAt(1)).not.toBe(revenueAt());
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    expect(api.ticks).toEqual([1]);
    expect(
      screen.getByText(
        "Live, simulated. May 2026 figures update every 5 seconds. Status, share and notes stay as published.",
      ),
    ).toBeInTheDocument();
  });

  it("asks for the next tick after 5 seconds", async () => {
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(api.ticks).toEqual([1]));
    await wait(LIVE_INTERVAL_MS - 500);
    expect(api.ticks).toEqual([1]);
    await wait(LIVE_INTERVAL_MS);
    expect(api.ticks).toEqual([1, 2]);
  });

  it("stops polling on Pause and keeps the figures, with focus on the same button, now Resume", async () => {
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    await user.click(button("Pause"));
    expect(button("Resume")).toHaveFocus();
    await wait(LIVE_INTERVAL_MS * 3);
    expect(api.ticks).toEqual([1]);
    expect(revenue()).toBe(revenueAt(1));
    expect(
      screen.getByText(
        "Paused. Live, simulated figures for May 2026. Status, share and notes stay as published.",
      ),
    ).toBeInTheDocument();
  });

  it("fetches the next tick at once on Resume", async () => {
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(api.ticks).toEqual([1]));
    await user.click(button("Pause"));
    await wait(LIVE_INTERVAL_MS * 2);
    await user.click(button("Resume"));
    expect(button("Pause")).toHaveFocus();
    await waitFor(() => expect(api.ticks).toEqual([1, 2]));
    await wait(LIVE_INTERVAL_MS);
    expect(api.ticks).toEqual([1, 2, 3]);
  });

  it("changes nothing after Pause pressed during the very first request", async () => {
    const { api, user } = setup();
    const release = api.hold();
    await user.click(button("Go live"));
    await waitFor(() => expect(api.ticks).toEqual([1]));
    await user.click(button("Pause"));
    release();
    await wait(LIVE_INTERVAL_MS * 2);
    expect(revenue()).toBe(revenueAt());
    expect(api.ticks).toEqual([1]);
    await user.click(button("Resume"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    expect(api.ticks).toEqual([1, 1]);
  });

  it("changes nothing after Pause pressed during a later request", async () => {
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    // A late answer that would look different, to be sure it is dropped.
    expect(revenueAt(30)).not.toBe(revenueAt(1));
    api.answer({ body: liveUpdate(dataset, 30) });
    const release = api.hold();
    await wait(LIVE_INTERVAL_MS);
    expect(api.ticks).toEqual([1, 2]);
    await user.click(button("Pause"));
    release();
    await wait(LIVE_INTERVAL_MS * 2);
    expect(revenue()).toBe(revenueAt(1));
    expect(api.ticks).toEqual([1, 2]);
  });

  it("brings back the published figures on Turn off live, focuses Go live, and starts again at tick 1", async () => {
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    await wait(LIVE_INTERVAL_MS);
    expect(api.ticks).toEqual([1, 2]);
    await user.click(button("Turn off live"));
    expect(revenue()).toBe(revenueAt());
    expect(button("Go live")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Turn off live" })).toBeNull();
    await wait(LIVE_INTERVAL_MS * 2);
    expect(api.ticks).toEqual([1, 2]);
    await user.click(button("Go live"));
    await waitFor(() => expect(api.ticks).toEqual([1, 2, 1]));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
  });

  it.each([
    ["a failed", "fail" as const],
    ["an invalid", { body: { tick: 2, period: "2026-05", rows: [] } }],
  ])(
    "keeps the figures on %s response, says so once, and asks for the same tick again",
    async (_, bad) => {
      const { api, user } = setup();
      await user.click(button("Go live"));
      await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
      const changes = countChanges(liveStatus());
      api.answer(bad);
      await wait(LIVE_INTERVAL_MS);
      expect(liveStatus()).toHaveTextContent(FAILED);
      expect(revenue()).toBe(revenueAt(1));
      await wait(LIVE_INTERVAL_MS * 2);
      expect(api.ticks).toEqual([1, 2, 2, 2]);
      expect(liveStatus()).toHaveTextContent(FAILED);
      expect(changes()).toBeLessThanOrEqual(2);
      expect(revenue()).toBe(revenueAt(1));
    },
  );

  it("starts clean after an error and Turn off live", async () => {
    const { api, user } = setup();
    api.answer("fail");
    await user.click(button("Go live"));
    await waitFor(() => expect(liveStatus()).toHaveTextContent(FAILED));
    await user.click(button("Turn off live"));
    api.answer("update");
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    expect(liveStatus()).not.toHaveTextContent(FAILED);
    expect(liveStatus()).not.toHaveTextContent(BACK);
  });

  it("says once that the figures are back", async () => {
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    api.answer("fail");
    await wait(LIVE_INTERVAL_MS);
    expect(liveStatus()).toHaveTextContent(FAILED);
    // The same update every time, so nothing else is worth saying.
    api.answer({ body: liveUpdate(dataset, 2) });
    await wait(LIVE_INTERVAL_MS);
    expect(liveStatus()).toHaveTextContent(BACK);
    const changes = countChanges(liveStatus());
    await wait(LIVE_INTERVAL_MS * 2);
    expect(api.ticks).toEqual([1, 2, 2, 3, 3]);
    expect(liveStatus()).toHaveTextContent(BACK);
    expect(changes()).toBe(0);
  });
});
