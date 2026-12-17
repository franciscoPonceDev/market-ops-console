import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WhenNear } from "./when-near";

// jsdom has no IntersectionObserver, so this one is moved by hand.
let observers: {
  margin: string | undefined;
  show: (near: boolean) => void;
  stopped: boolean;
}[] = [];

function fakeObserver() {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      entry: (typeof observers)[number];
      constructor(
        callback: (entries: { isIntersecting: boolean }[]) => void,
        options?: { rootMargin?: string },
      ) {
        this.entry = {
          margin: options?.rootMargin,
          show: (near) => callback([{ isIntersecting: near }]),
          stopped: false,
        };
        observers.push(this.entry);
      }
      observe() {}
      disconnect() {
        this.entry.stopped = true;
      }
    },
  );
}

const draw = () =>
  render(
    <WhenNear margin={150} placeholder={<p>Waiting</p>}>
      <p>Drawing</p>
    </WhenNear>,
  );

describe("WhenNear", () => {
  beforeEach(() => {
    observers = [];
    fakeObserver();
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows the placeholder while far from the screen", () => {
    draw();
    act(() => observers[0]?.show(false));
    expect(screen.getByText("Waiting")).toBeInTheDocument();
    expect(screen.queryByText("Drawing")).not.toBeInTheDocument();
  });

  it("shows the content once within the margin, and stops watching", () => {
    draw();
    expect(observers[0]?.margin).toBe("150px 0px");
    act(() => observers[0]?.show(true));
    expect(screen.getByText("Drawing")).toBeInTheDocument();
    expect(screen.queryByText("Waiting")).not.toBeInTheDocument();
    expect(observers[0]?.stopped).toBe(true);
  });

  it("shows the content when a key is pressed, so Tab doesn't skip what is inside", () => {
    draw();
    fireEvent.keyDown(document.body, { key: "Tab" });
    expect(screen.getByText("Drawing")).toBeInTheDocument();
  });

  it("shows the content for printing", () => {
    draw();
    fireEvent(window, new Event("beforeprint"));
    expect(screen.getByText("Drawing")).toBeInTheDocument();
  });

  it("shows the content on a wide screen once the page is idle, because printing can't wait for a download", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    draw();
    expect(screen.getByText("Waiting")).toBeInTheDocument();
    expect(await screen.findByText("Drawing")).toBeInTheDocument();
  });

  it("keeps waiting on a narrow screen, however idle", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers();
    draw();
    act(() => vi.advanceTimersByTime(60_000));
    vi.useRealTimers();
    expect(screen.getByText("Waiting")).toBeInTheDocument();
  });

  it("shows the content at once where the browser can't watch for it", () => {
    vi.unstubAllGlobals();
    draw();
    expect(screen.getByText("Drawing")).toBeInTheDocument();
  });
});
