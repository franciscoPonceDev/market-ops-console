import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendBeacon } from "@/lib/send-beacon";
import { WebVitals } from "./web-vitals";

const reported = vi.hoisted(() => ({
  callbacks: [] as ((metric: unknown) => void)[],
}));
vi.mock("next/web-vitals", () => ({
  useReportWebVitals: (callback: (metric: unknown) => void) => {
    reported.callbacks.push(callback);
  },
}));
vi.mock("@/lib/send-beacon", () => ({ sendBeacon: vi.fn() }));

const metric = {
  id: "v5-1",
  name: "LCP",
  value: 1234.5,
  delta: 1234.5,
  rating: "good",
  navigationType: "navigate",
  entries: [],
};

beforeEach(() => {
  reported.callbacks.length = 0;
  vi.mocked(sendBeacon).mockClear();
});
afterEach(() => window.history.replaceState(null, "", "/"));

describe("WebVitals", () => {
  it("beacons each metric to /api/vitals, without the query", () => {
    window.history.replaceState(null, "", "/?mode=analyst&market=de");
    render(<WebVitals />);
    reported.callbacks[0]?.(metric);
    expect(sendBeacon).toHaveBeenCalledExactlyOnceWith("/api/vitals", {
      id: "v5-1",
      name: "LCP",
      value: 1234.5,
      rating: "good",
      navigationType: "navigate",
      path: "/",
    });
  });

  it("hands Next the same function on every render, so nothing is reported twice", () => {
    const { rerender } = render(<WebVitals />);
    rerender(<WebVitals />);
    expect(reported.callbacks.length).toBeGreaterThan(1);
    expect(new Set(reported.callbacks).size).toBe(1);
  });

  it("renders nothing", () => {
    const { container } = render(<WebVitals />);
    expect(container).toBeEmptyDOMElement();
  });

  it("skips a metric the server wouldn't take", () => {
    render(<WebVitals />);
    reported.callbacks[0]?.({ ...metric, name: "Next.js-hydration" });
    expect(sendBeacon).not.toHaveBeenCalled();
  });
});
