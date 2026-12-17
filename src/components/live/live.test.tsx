import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import {
  rule,
  useAlertsApi as registerAlerts,
} from "@/components/alerts/alert-test-utils";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "@/components/dashboard/dashboard";
import type { AlertRule } from "@/lib/schemas/alerts";
import { breaches } from "@/lib/alerts";
import { formatRevenue } from "@/lib/format";
import { useViewParams } from "@/lib/use-view-params";
import { summariseLive } from "@/lib/live/summary";
import { liveUpdate } from "@/lib/live/generate";
import { overlayLive } from "@/lib/live/overlay";
import { topMovers, totals } from "@/lib/selectors";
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

function Drill() {
  const [, set] = useViewParams();
  return (
    <>
      <button onClick={() => void set({ market: MARKET })}>Drill in</button>
      <button onClick={() => void set({ period: "2026-03" })}>March</button>
      <button onClick={() => void set({ mode: "analyst" })}>Analyst</button>
    </>
  );
}

function setup(search = `?market=${MARKET}`, rules: AlertRule[] = []) {
  const urls: string[] = [];
  const api = liveApi();
  server.use(...api.handlers);
  registerAlerts(rules);
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const view = render(
    <>
      <Drill />
      <Dashboard dataset={dataset} />
    </>,
    {
      wrapper: withNuqsTestingAdapter({
        searchParams: search,
        hasMemory: true,
        onUrlUpdate: ({ queryString }) => urls.push(queryString),
      }),
    },
  );
  return { api, user, urls, ...view };
}

/** The published figures with every number in the latest month scaled, as the given tick. */
function scaled(tick: number, factor: number) {
  const update = liveUpdate(dataset, 0);
  return {
    ...update,
    tick,
    rows: update.rows.map((row) => ({
      ...row,
      actual: Math.round(row.actual * factor),
    })),
  };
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

  it("says no live figures arrived when paused before the first ones, not that they are shown", async () => {
    const { api, user } = setup();
    api.answer("fail");
    await user.click(button("Go live"));
    await waitFor(() => expect(liveStatus()).toHaveTextContent(FAILED));
    await user.click(button("Pause"));
    expect(
      screen.getByText(
        "Paused before any live figures arrived. All figures are as published.",
      ),
    ).toBeInTheDocument();
  });

  it("gives up on an answer that never comes, says so, and asks for the same tick again", async () => {
    // Fake timers don't move AbortSignal.timeout, so it runs on a faked setTimeout here.
    const timeout = vi
      .spyOn(AbortSignal, "timeout")
      .mockImplementation((ms) => {
        const controller = new AbortController();
        setTimeout(
          () => controller.abort(new DOMException("slow", "TimeoutError")),
          ms,
        );
        return controller.signal;
      });
    onTestFinished(() => timeout.mockRestore());
    const { api, user } = setup();
    await user.click(button("Go live"));
    await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
    const release = api.hold();
    await wait(LIVE_INTERVAL_MS);
    expect(api.ticks).toEqual([1, 2]);
    await wait(LIVE_INTERVAL_MS * 3);
    expect(liveStatus()).toHaveTextContent(FAILED);
    expect(api.ticks.slice(0, 3)).toEqual([1, 2, 2]);
    release();
  });

  it("announces the radar's figures for the reader's choices only, not for ticks or Turn off", async () => {
    const { api, user } = setup();
    const caption = () => screen.getByTestId("radar-caption").textContent;
    const announcement = screen.getByTestId("radar-announcement");
    const published = caption();
    await user.click(button("Go live"));
    await waitFor(() => expect(caption()).not.toBe(published));
    expect(announcement).toBeEmptyDOMElement();

    await user.click(
      within(screen.getByRole("group", { name: "Show figures for" })).getByRole(
        "radio",
        { name: "Vs forecast" },
      ),
    );
    expect(announcement).toHaveTextContent(caption() ?? "");
    expect(announcement).toHaveTextContent(/^Vs forecast: /);

    // Old figures don't stay behind for a screen reader to find, and emptying it says nothing.
    const chosen = caption();
    api.answer({ body: scaled(2, 1.1) });
    await wait(LIVE_INTERVAL_MS);
    expect(caption()).not.toBe(chosen);
    expect(announcement).toBeEmptyDOMElement();

    await user.click(button("Turn off live"));
    expect(announcement).toBeEmptyDOMElement();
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

  it("leaves the URL alone, and stays on when drilling into a market", async () => {
    const { api, user, urls } = setup("");
    await user.click(button("Go live"));
    await waitFor(() => expect(api.ticks).toEqual([1]));
    await user.click(button("Pause"));
    await user.click(button("Resume"));
    await waitFor(() => expect(api.ticks).toEqual([1, 2]));
    expect(urls).toEqual([]);
    await user.click(button("Drill in"));
    expect(
      await screen.findByRole("heading", { level: 2, name: /^Germany/ }),
    ).toBeInTheDocument();
    expect(button("Pause")).toBeInTheDocument();
    expect(revenue()).toBe(revenueAt(2));
    expect(api.ticks).toEqual([1, 2]);
  });

  it("keeps an earlier month as published", async () => {
    const { api, user } = setup(`?market=${MARKET}&period=2026-03`);
    const march = formatRevenue(
      totals(dataset, { marketId: MARKET }, "2026-03")?.actual ?? 0,
    );
    await user.click(button("Go live"));
    await waitFor(() => expect(api.ticks).toEqual([1]));
    await wait(LIVE_INTERVAL_MS * 2);
    expect(revenue()).toBe(march);
  });

  it("flags follow the live figures, and the status pill stays as published", async () => {
    // Germany sits at 92.2% of forecast, just clear of this rule, until the figures move.
    const edge = { ...rule, threshold: 92.2 };
    const latest = dataset.meta.latestPeriod;
    const at = (source: typeof dataset) =>
      breaches(source, [edge], { period: latest }).has(MARKET);
    expect(at(dataset)).toBe(false);
    expect(at(overlayLive(dataset, liveUpdate(dataset, 1)))).toBe(true);
    const { user } = setup(`?market=${MARKET}`, [edge]);
    await screen.findAllByText("Off track");
    const pills = () =>
      ["On track", "At risk", "Off track"].map(
        (label) => screen.queryAllByText(label).length,
      );
    const published = pills();
    expect(screen.queryByText("Breaches an alert rule.")).toBeNull();
    await user.click(button("Go live"));
    expect(
      await screen.findByText("Breaches an alert rule."),
    ).toBeInTheDocument();
    expect(pills()).toEqual(published);
  });

  it("announces a meaningful change, at most once every 3 ticks", async () => {
    const { api, user } = setup();
    const node = { marketId: MARKET };
    const at = (update: ReturnType<typeof scaled>) =>
      overlayLive(dataset, update);
    api.answer({ body: scaled(1, 0.97) });
    await user.click(button("Go live"));
    const first = summariseLive(dataset, at(scaled(1, 0.97)), node, []);
    await waitFor(() => expect(liveStatus()).toHaveTextContent(first ?? ""));
    expect(first).toMatch(/^May 2026: Revenue is down/);
    // Bigger moves follow, but they wait for the 3 ticks to pass.
    for (const tick of [2, 3]) {
      api.answer({ body: scaled(tick, 0.9) });
      await wait(LIVE_INTERVAL_MS);
      expect(liveStatus()).toHaveTextContent(first ?? "");
    }
    api.answer({ body: scaled(4, 0.9) });
    await wait(LIVE_INTERVAL_MS);
    const later = summariseLive(
      at(scaled(1, 0.97)),
      at(scaled(4, 0.9)),
      node,
      [],
    );
    expect(later).not.toBe(first);
    expect(liveStatus()).toHaveTextContent(later ?? "");
  });

  it("starts a new comparison, silently, when the view changes", async () => {
    const { api, user } = setup("");
    api.answer({ body: scaled(1, 0.97) });
    await user.click(button("Go live"));
    await waitFor(() =>
      expect(liveStatus()).toHaveTextContent(/Revenue is down/),
    );
    for (const tick of [2, 3]) {
      api.answer({ body: scaled(tick, 0.9) });
      await wait(LIVE_INTERVAL_MS);
    }
    await user.click(button("Drill in"));
    await screen.findByRole("heading", { level: 2, name: /^Germany/ });
    expect(liveStatus()).toBeEmptyDOMElement();
    // Without the new comparison, this tick would say Germany's revenue fell since the portfolio was announced.
    api.answer({ body: scaled(4, 0.9) });
    await wait(LIVE_INTERVAL_MS);
    expect(api.ticks).toEqual([1, 2, 3, 4]);
    expect(liveStatus()).toBeEmptyDOMElement();
  });

  describe("focus", () => {
    const latest = dataset.meta.latestPeriod;
    const third = topMovers(dataset, {
      period: latest,
      metric: "mom",
      count: 3,
    }).gainers[2]?.market;

    /** The published figures, except one market's revenue is halved, so it falls out of the top three. */
    function withoutThird(tick: number) {
      const update = liveUpdate(dataset, 0);
      return {
        ...update,
        tick,
        rows: update.rows.map((row) =>
          row.marketId === third?.id
            ? { ...row, actual: Math.round(row.actual / 2) }
            : row,
        ),
      };
    }

    const riser = () =>
      within(
        screen.getByRole("heading", { name: "Biggest risers" }).parentElement ??
          document.body,
      ).queryByRole("link", { name: third?.name ?? "" });

    async function goLiveThenDrop() {
      const ctx = setup("");
      ctx.api.answer({ body: liveUpdate(dataset, 0) });
      await ctx.user.click(button("Go live"));
      await waitFor(() => expect(ctx.api.ticks).toEqual([1]));
      expect(riser()).not.toBeNull();
      return ctx;
    }

    it("moves focus to the view heading, without scrolling, when a tick removes the focused link", async () => {
      const { api } = await goLiveThenDrop();
      act(() => riser()?.focus());
      expect(riser()).toHaveFocus();
      const focus = vi.spyOn(HTMLElement.prototype, "focus");
      api.answer({ body: withoutThird(2) });
      await wait(LIVE_INTERVAL_MS);
      expect(riser()).toBeNull();
      expect(
        screen.getByRole("heading", { level: 2, name: /^Portfolio/ }),
      ).toHaveFocus();
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      focus.mockRestore();
    });

    it("takes no focus when only the Pause button had it", async () => {
      const { api } = await goLiveThenDrop();
      api.answer({ body: withoutThird(2) });
      await wait(LIVE_INTERVAL_MS);
      expect(riser()).toBeNull();
      expect(button("Pause")).toHaveFocus();
    });

    it("takes no focus when nothing was focused", async () => {
      const { api } = await goLiveThenDrop();
      act(() => button("Pause").blur());
      api.answer({ body: withoutThird(2) });
      await wait(LIVE_INTERVAL_MS);
      expect(riser()).toBeNull();
      expect(document.body).toHaveFocus();
    });

    it("takes no focus from elsewhere, even after a link there was focused first", async () => {
      const { api } = await goLiveThenDrop();
      act(() => riser()?.focus());
      const elsewhere = button("Drill in");
      act(() => elsewhere.focus());
      api.answer({ body: withoutThird(2) });
      await wait(LIVE_INTERVAL_MS);
      expect(riser()).toBeNull();
      expect(elsewhere).toHaveFocus();
    });
  });

  describe("tint", () => {
    const tile = () =>
      screen.getByText("Revenue", { selector: "p.text-small" }).parentElement;
    const tint = () => tile()?.querySelector("[data-tint]") ?? null;

    it("tints a tile whose live value changed, not on first render", async () => {
      const { user } = setup();
      expect(tint()).toBeNull();
      await user.click(button("Go live"));
      await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
      expect(tint()).toHaveAttribute("aria-hidden", "true");
    });

    it("does not tint when the shown value is the same", async () => {
      const { api, user } = setup();
      api.answer({ body: liveUpdate(dataset, 0) });
      await user.click(button("Go live"));
      await waitFor(() => expect(api.ticks).toEqual([1]));
      await wait(LIVE_INTERVAL_MS);
      expect(tint()).toBeNull();
    });

    it.each(["Drill in", "March", "Analyst"])(
      "does not tint when the view, month or mode changes (%s)",
      async (control) => {
        const { api, user } = setup("");
        api.answer({ body: liveUpdate(dataset, 0) });
        await user.click(button("Go live"));
        await waitFor(() => expect(api.ticks).toEqual([1]));
        await user.click(button(control));
        await wait(LIVE_INTERVAL_MS);
        expect(tint()).toBeNull();
      },
    );

    it("does not tint on Turn off", async () => {
      const { user } = setup();
      await user.click(button("Go live"));
      await waitFor(() => expect(revenue()).toBe(revenueAt(1)));
      const before = tint();
      await user.click(button("Turn off live"));
      expect(revenue()).toBe(revenueAt());
      expect(tint()).toBe(before);
    });
  });
});
