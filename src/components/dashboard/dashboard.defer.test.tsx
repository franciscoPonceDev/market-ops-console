import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { mapModel } from "@/components/charts/map-model";
import { resolveView } from "@/lib/resolve-view";
import { useViewParams } from "@/lib/use-view-params";
import { Dashboard } from "./dashboard";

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
  return <p data-testid="header">{useViewParams()[0].heat}</p>;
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
