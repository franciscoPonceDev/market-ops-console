import { render, screen } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { Dashboard } from "./dashboard";

const renderAt = (searchParams: string) =>
  render(<Dashboard dataset={dataset} />, {
    wrapper: withNuqsTestingAdapter({ searchParams }),
  });

/** True when `a` comes before `b` in the document. */
const before = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

const risks = () => screen.queryByRole("heading", { name: "Top risks" });

describe("Dashboard order", () => {
  it("puts Top risks after the key figures and before the revenue chart in Executive", () => {
    renderAt("");
    const heading = screen.getByRole("heading", { name: "Top risks" });
    const [figures] = screen.getAllByText("Vs forecast", { exact: true });
    // The first table button belongs to the revenue chart.
    const [chart] = screen.getAllByRole("button", { name: "View as table" });
    expect(before(figures as Element, heading)).toBe(true);
    expect(before(heading, chart as Element)).toBe(true);
  });

  it.each(["?market=de", "?market=de&product=veltrix"])(
    "has no Top risks on a market page: %s",
    (search) => {
      renderAt(search);
      expect(risks()).not.toBeInTheDocument();
    },
  );

  it.each(["", "?market=de"])(
    "puts the breadcrumb before the view title: %s",
    (search) => {
      renderAt(search);
      const title = screen.getByRole("heading", { level: 2 });
      expect(
        before(screen.getByRole("navigation", { name: "Breadcrumb" }), title),
      ).toBe(true);
    },
  );

  it("makes Go live the first control after the title", () => {
    renderAt("");
    const title = screen.getByRole("heading", { level: 2 });
    const controls = [
      ...document.querySelectorAll<HTMLElement>("a[href], button"),
    ].filter((el) => before(title, el));
    expect(controls[0]).toBe(screen.getByRole("button", { name: "Go live" }));
  });
});
