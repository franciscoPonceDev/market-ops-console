import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InPlaceLink } from "./in-place-link";

function setup(search: string, props: { hrefAt?: () => string } = {}) {
  window.history.replaceState(null, "", `/${search}`);
  const push = vi.spyOn(window.history, "pushState");
  render(
    <InPlaceLink href="?market=de&period=2026-03" {...props}>
      Germany
    </InPlaceLink>,
  );
  return { push, link: screen.getByRole("link", { name: "Germany" }) };
}

describe("InPlaceLink", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renders a real link with the href", () => {
    const { link } = setup("");
    expect(link).toHaveAttribute("href", "?market=de&period=2026-03");
  });

  it("pushes its href with native pushState and cancels navigation", () => {
    const { push, link } = setup("?market=it");
    expect(fireEvent.click(link)).toBe(false);
    expect(push).toHaveBeenCalledExactlyOnceWith(
      null,
      "",
      "?market=de&period=2026-03",
    );
  });

  it("pushes the target built at click time instead of the href", () => {
    const { push, link } = setup("?mode=analyst", {
      hrefAt: () => `?mode=analyst&${new URLSearchParams("market=fr")}`,
    });
    fireEvent.click(link);
    expect(push).toHaveBeenCalledExactlyOnceWith(
      null,
      "",
      "?mode=analyst&market=fr",
    );
  });

  it("does nothing when the URL already has the same params in any order", () => {
    const { push, link } = setup("?period=2026-03&market=de");
    fireEvent.click(link);
    expect(push).not.toHaveBeenCalled();
  });

  it("pushes when the params match but the path differs", () => {
    window.history.replaceState(null, "", "/other?market=de&period=2026-03");
    const push = vi.spyOn(window.history, "pushState");
    render(<InPlaceLink href="/?market=de&period=2026-03">Go</InPlaceLink>);
    fireEvent.click(screen.getByRole("link", { name: "Go" }));
    expect(push).toHaveBeenCalledOnce();
  });

  it("pushes when an extra param is present", () => {
    const { push, link } = setup("?market=de&period=2026-03&mode=analyst");
    fireEvent.click(link);
    expect(push).toHaveBeenCalledOnce();
  });

  it.each([
    ["ctrl", { ctrlKey: true }],
    ["meta", { metaKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
    ["a non-primary button", { button: 1 }],
  ])("leaves a click with %s to the browser", (_name, init) => {
    const { push, link } = setup("");
    // Checked after React's handler ran; preventing it here only silences jsdom's navigation.
    let prevented: boolean | undefined;
    document.addEventListener(
      "click",
      (event) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      },
      { once: true },
    );
    fireEvent.click(link, init);
    expect(prevented).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });
});

describe("InPlaceLink same-URL check", () => {
  afterEach(() => vi.restoreAllMocks());

  it("compares params exactly, not by a loose join", () => {
    window.history.replaceState(null, "", "/?x=1&y=2");
    const push = vi.spyOn(window.history, "pushState");
    render(<InPlaceLink href="?x=1%26y%2C2">Odd</InPlaceLink>);
    fireEvent.click(screen.getByRole("link", { name: "Odd" }));
    expect(push).toHaveBeenCalledOnce();
  });
});
