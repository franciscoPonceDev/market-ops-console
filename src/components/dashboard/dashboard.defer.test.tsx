import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { mapModel } from "@/components/charts/map-model";
import { resolveView } from "@/lib/resolve-view";
import { useViewParams } from "@/lib/use-view-params";
import { Dashboard } from "./dashboard";
// Loaded up front, so the first wait for the lazy drawing isn’t spent importing it.
import "@/components/charts/revenue-chart-plot";

// Both run while the dashboard draws, so what is on the page at that moment shows what came first.
vi.mock("@/lib/resolve-view", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/resolve-view")>();
  return { ...actual, resolveView: vi.fn(actual.resolveView) };
});
vi.mock("@/components/charts/map-model", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/charts/map-model")>();
  return { ...actual, mapModel: vi.fn(actual.mapModel) };
});

/** Stands for the header, which follows the URL too. */
function Header() {
  const [{ heat, period }, setParams] = useViewParams();
  return (
    <>
      <button type="button" onClick={() => void setParams({ period: null })}>
        Clear period
      </button>
      <p data-testid="header">{heat}</p>
      <p data-testid="period">{period}</p>
    </>
  );
}

const yoy = () =>
  within(
    screen.getByRole("group", { name: "Change shown" }),
  ).getByRole<HTMLInputElement>("radio", { name: "YoY" });

const draw = () =>
  render(
    <>
      <Header />
      <Dashboard dataset={dataset} />
    </>,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
  );

describe("Dashboard drawing order", () => {
  // Back to the real function each time: a test's own version would otherwise run in the next one.
  beforeEach(async () => {
    const view =
      await vi.importActual<typeof import("@/lib/resolve-view")>(
        "@/lib/resolve-view",
      );
    const map = await vi.importActual<
      typeof import("@/components/charts/map-model")
    >("@/components/charts/map-model");
    vi.mocked(resolveView).mockReset().mockImplementation(view.resolveView);
    vi.mocked(mapModel).mockReset().mockImplementation(map.mapModel);
  });

  it("puts the title on the page before it works out the sections further down", async () => {
    const actual = vi.mocked(mapModel).getMockImplementation();
    const titleThere: boolean[] = [];
    vi.mocked(mapModel).mockImplementation((...args) => {
      titleThere.push(screen.queryByRole("heading", { level: 2 }) !== null);
      return actual!(...args);
    });
    draw();
    expect(
      await screen.findByRole("heading", { name: "Markets map" }),
    ).toBeInTheDocument();
    expect(titleThere[0]).toBe(true);
  });

  it("draws the top once on arrival, not again when the sections follow", async () => {
    draw();
    await screen.findByRole("heading", { name: "Markets map" });
    expect(resolveView).toHaveBeenCalledOnce();
  });

  it("shows a new choice in the header before it redraws", async () => {
    draw();
    await screen.findByRole("group", { name: "Change shown" });
    const actual = vi.mocked(resolveView).getMockImplementation();
    const shown: (string | null)[] = [];
    vi.mocked(resolveView).mockImplementation((...args) => {
      if (args[1].heat === "yoy")
        shown.push(screen.getByTestId("header").textContent);
      return actual!(...args);
    });
    await userEvent.click(yoy());
    expect(shown.length).toBeGreaterThan(0);
    expect(shown[0]).toBe("yoy");
  });

  it("shows a new choice on its own control before it redraws", async () => {
    draw();
    await screen.findByRole("group", { name: "Change shown" });
    const box = screen.getByRole("checkbox", { name: "Europe" });
    const actual = vi.mocked(resolveView).getMockImplementation();
    const shown: boolean[][] = [];
    vi.mocked(resolveView).mockImplementation((...args) => {
      shown.push([
        yoy().checked,
        screen.getByRole<HTMLInputElement>("checkbox", { name: "Europe" })
          .checked,
      ]);
      return actual!(...args);
    });
    await userEvent.click(yoy());
    expect(shown[0]).toEqual([true, true]);
    shown.length = 0;
    await userEvent.click(box);
    expect(shown[0]).toEqual([true, false]);
  });

  it("changes the Go live button before it redraws", async () => {
    draw();
    const button = await screen.findByRole("button", { name: "Go live" });
    const actual = vi.mocked(resolveView).getMockImplementation();
    const paused: boolean[] = [];
    vi.mocked(resolveView).mockImplementation((...args) => {
      paused.push(screen.queryByRole("button", { name: "Pause" }) !== null);
      return actual!(...args);
    });
    await userEvent.click(button);
    expect(paused.length).toBeGreaterThan(0);
    expect(paused[0]).toBe(true);
  });
});

describe("Dashboard clicks before the redraw is done", () => {
  beforeEach(async () => {
    const view =
      await vi.importActual<typeof import("@/lib/resolve-view")>(
        "@/lib/resolve-view",
      );
    vi.mocked(resolveView).mockReset().mockImplementation(view.resolveView);
    window.history.replaceState(null, "", "/");
  });
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  /** Draws the dashboard, then keeps every later redraw from finishing. */
  async function drawThenHold() {
    render(
      <Suspense>
        <Header />
        <Dashboard dataset={dataset} />
      </Suspense>,
      { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
    );
    await screen.findByRole("group", { name: "Change shown" });
    const never = new Promise<never>(() => {});
    vi.mocked(resolveView).mockImplementation(() => {
      // How React is told that a redraw has to wait.
      throw never;
    });
  }
  const month = (name: string) =>
    screen.findByRole("button", { name: new RegExp(`^${name}: actual`) });
  const germany = () => {
    const [link] = screen.getAllByRole("link", { name: "Germany" });
    if (!link) throw new Error("no link");
    return link;
  };
  const wentTo = () =>
    Object.fromEntries(new URLSearchParams(window.location.search));

  it("a link keeps a choice made just before it", async () => {
    await drawThenHold();
    await userEvent.click(yoy());
    await userEvent.click(germany());
    expect(wentTo()).toMatchObject({ market: "de", heat: "yoy" });
  });

  it("a link goes to the month chosen just before it", async () => {
    await drawThenHold();
    await userEvent.click(await month("Apr 2026"));
    await userEvent.click(germany());
    expect(wentTo()).toMatchObject({ market: "de", period: "2026-04" });
  });

  it("a heat map cell still goes to its own month", async () => {
    await drawThenHold();
    await userEvent.click(await month("Apr 2026"));
    await userEvent.click(
      screen.getByRole("link", { name: /^Germany, May 2026/ }),
    );
    expect(wentTo()).toMatchObject({ market: "de", period: "2026-05" });
  });

  it("a link goes to the latest month when the period was just cleared", async () => {
    render(
      <Suspense>
        <Header />
        <Dashboard dataset={dataset} />
      </Suspense>,
      {
        wrapper: withNuqsTestingAdapter({
          hasMemory: true,
          searchParams: "?period=2026-03",
        }),
      },
    );
    await screen.findByRole("group", { name: "Change shown" });
    const never = new Promise<never>(() => {});
    vi.mocked(resolveView).mockImplementation(() => {
      throw never;
    });
    await userEvent.click(screen.getByRole("button", { name: "Clear period" }));
    await userEvent.click(germany());
    expect(wentTo()).toMatchObject({
      market: "de",
      period: dataset.meta.latestPeriod,
    });
  });

  it("the month still drawn as selected can be chosen again", async () => {
    await drawThenHold();
    await userEvent.click(await month("Apr 2026"));
    expect(screen.getByTestId("period")).toHaveTextContent("2026-04");
    await userEvent.click(await month("May 2026"));
    expect(screen.getByTestId("period")).toHaveTextContent("2026-05");
  });
});
