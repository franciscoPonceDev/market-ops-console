import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DrillBreadcrumb } from "./drill-breadcrumb";

afterEach(() => vi.restoreAllMocks());

it("updates the URL in place when an ancestor is clicked", () => {
  window.history.replaceState(null, "", "/?region=eu&period=2026-05");
  const push = vi.spyOn(window.history, "pushState");
  render(
    <DrillBreadcrumb
      items={[
        { label: "Portfolio", href: "?period=2026-05" },
        { label: "Europe" },
      ]}
    />,
  );
  fireEvent.click(screen.getByRole("link", { name: "Portfolio" }));
  expect(push).toHaveBeenCalledExactlyOnceWith(null, "", "?period=2026-05");
});
