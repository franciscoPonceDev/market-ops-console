import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { useViewParams } from "@/lib/use-view-params";
import { Dashboard } from "./dashboard";

function Controls() {
  const [, set] = useViewParams();
  return (
    <>
      <button onClick={() => void set({ market: "de", period: "2026-03" })}>
        Go to Germany
      </button>
      <button onClick={() => void set({ mode: "analyst" })}>Analyst</button>
      <button onClick={() => void set({ period: "2026-03" })}>March</button>
      <button onClick={() => void set({ period: "2026-05" })}>May</button>
    </>
  );
}

function setup() {
  render(
    <>
      <Controls />
      <Dashboard dataset={dataset} />
    </>,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
  );
  return {
    go: screen.getByRole("button", { name: "Go to Germany" }),
    analyst: screen.getByRole("button", { name: "Analyst" }),
    heading: () => screen.getByRole("heading", { level: 2 }),
    status: () => screen.getByRole("status"),
  };
}

const viewName = (name: string) =>
  screen.findByRole("heading", { level: 2, name });

describe("Dashboard focus and announcement", () => {
  afterEach(() => vi.restoreAllMocks());

  it("leaves focus alone and announces nothing on first render", () => {
    const { status } = setup();
    expect(document.body).toHaveFocus();
    expect(status()).toBeEmptyDOMElement();
  });

  it("moves focus to the view heading when focus was lost, without scrolling", async () => {
    const { go, heading, status } = setup();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    await act(async () => go.click());
    await viewName("Germany, Mar 2026");
    expect(heading()).toHaveFocus();
    expect(heading()).toHaveAttribute("tabindex", "-1");
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(status()).toBeEmptyDOMElement();
  });

  it("moves focus to the heading when the focused element is off-screen", async () => {
    const { go, heading, status } = setup();
    vi.spyOn(go, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, window.innerHeight + 100, 50, 20),
    );
    go.focus();
    await act(async () => go.click());
    await viewName("Germany, Mar 2026");
    expect(heading()).toHaveFocus();
    expect(status()).toBeEmptyDOMElement();
  });

  it("keeps focus where it is when on screen, and announces the new view", async () => {
    const { go, heading, status } = setup();
    go.focus();
    await act(async () => go.click());
    await viewName("Germany, Mar 2026");
    expect(go).toHaveFocus();
    expect(heading()).not.toHaveFocus();
    expect(status()).toHaveTextContent("Germany, Mar 2026");
  });

  it("announces a change of month alone", async () => {
    const { status } = setup();
    const march = screen.getByRole("button", { name: "March" });
    march.focus();
    await act(async () => march.click());
    await viewName("Portfolio, Mar 2026");
    expect(status()).toHaveTextContent("Portfolio, Mar 2026");
  });

  it("moves lost focus when a new URL spells out the view already shown", async () => {
    const { heading } = setup();
    await act(async () => screen.getByRole("button", { name: "May" }).click());
    expect(heading()).toHaveTextContent("Portfolio, May 2026");
    await waitFor(() => expect(heading()).toHaveFocus());
  });

  it("clears the last announcement when the next change moves focus", async () => {
    const { go, heading, status } = setup();
    const march = screen.getByRole("button", { name: "March" });
    march.focus();
    await act(async () => march.click());
    await viewName("Portfolio, Mar 2026");
    march.blur();
    await act(async () => go.click());
    await viewName("Germany, Mar 2026");
    expect(heading()).toHaveFocus();
    expect(status()).toBeEmptyDOMElement();
  });

  it("moves focus when the focused element was scrolled off above", async () => {
    const { go, heading } = setup();
    vi.spyOn(go, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, -100, 50, 20),
    );
    go.focus();
    await act(async () => go.click());
    await viewName("Germany, Mar 2026");
    expect(heading()).toHaveFocus();
  });

  it("neither moves focus nor announces on a mode change", async () => {
    const { analyst, status } = setup();
    analyst.focus();
    await userEvent.click(analyst);
    expect(analyst).toHaveFocus();
    expect(status()).toBeEmptyDOMElement();
  });

  it("does not move focus to the heading for a mode change from nowhere", async () => {
    const { analyst, heading } = setup();
    await act(async () => analyst.click());
    expect(heading()).not.toHaveFocus();
  });
});
